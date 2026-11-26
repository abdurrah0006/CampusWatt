import { sendSuccess } from '../utils/apiResponse.js';
import { ADMIN_ROLE, checkLogin } from '../services/authService.js';

export async function login(req, res) {
  const { username, password } = req.validated.body;
  const { token, expiresIn } = await checkLogin(username, password);
  return sendSuccess(res, { token, expiresIn });
}

export async function getCurrentAdmin(req, res) {
  return sendSuccess(res, { role: ADMIN_ROLE });
}
