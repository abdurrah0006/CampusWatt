import rateLimit from 'express-rate-limit';
import { sendError } from '../utils/apiResponse.js';

const WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

export const loginRateLimiter = rateLimit({
  windowMs: WINDOW_MINUTES * 60 * 1000,
  limit: MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) =>
    sendError(res, 429, {
      code: 'TOO_MANY_LOGIN_ATTEMPTS',
      message: `Too many login attempts. Please wait ${WINDOW_MINUTES} minutes and try again.`,
    }),
});
