import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, timingSafeEqual } from 'node:crypto';
import { env, isAuthConfigured } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const ADMIN_ROLE = 'admin';
export const JWT_ALGORITHM = 'HS256';
export const INVALID_LOGIN_MESSAGE = 'Invalid username or password';

// Helpers
function sha256(text) {
  return createHash('sha256').update(text).digest();
}

function isSameText(a, b) {
  return timingSafeEqual(sha256(a), sha256(b));
}

function assertAuthConfigured() {
  if (!isAuthConfigured()) {
    throw ApiError.unavailable('Admin login is not configured on this server.');
  }
}

async function isPasswordCorrect(password) {
  try {
    return await bcrypt.compare(password, env.adminPasswordHash);
  } catch {
    return false;
  }
}

// Login
export async function checkLogin(username, password) {
  assertAuthConfigured();
  const usernameMatches = isSameText(username, env.adminUsername);
  const passwordMatches = await isPasswordCorrect(password);
  if (!usernameMatches || !passwordMatches) {
    throw ApiError.unauthorized(INVALID_LOGIN_MESSAGE);
  }
  return createAdminToken();
}

// Tokens
export function createAdminToken() {
  const token = jwt.sign({ role: ADMIN_ROLE }, env.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
  const { iat, exp } = jwt.decode(token);
  return { token, expiresIn: exp - iat };
}

export function verifyAdminToken(token) {
  assertAuthConfigured();
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: [JWT_ALGORITHM] });
    if (payload.role !== ADMIN_ROLE) {
      throw ApiError.unauthorized('This token does not have admin access. Please log in again.');
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Your session has expired. Please log in again.');
    }
    throw ApiError.unauthorized('Your login token is not valid. Please log in again.');
  }
}
