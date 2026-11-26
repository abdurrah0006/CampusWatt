import { ApiError } from '../utils/ApiError.js';
import { verifyAdminToken } from '../services/authService.js';

const BEARER_PREFIX = 'Bearer ';

function readBearerToken(req) {
  const header = req.get('authorization') || '';
  if (!header.startsWith(BEARER_PREFIX)) return '';
  return header.slice(BEARER_PREFIX.length).trim();
}

export function requireAuth(req, res, next) {
  const token = readBearerToken(req);
  if (!token) {
    return next(ApiError.unauthorized('You must be logged in as admin to make this change.'));
  }
  try {
    req.admin = verifyAdminToken(token);
    return next();
  } catch (error) {
    return next(error);
  }
}
