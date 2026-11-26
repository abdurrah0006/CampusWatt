import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { loginRateLimiter } from '../middleware/loginRateLimiter.js';
import { loginBodySchema } from '../validators/authValidators.js';
import { getCurrentAdmin, login } from '../controllers/authController.js';

const router = Router();

router.post('/login', loginRateLimiter, validate({ body: loginBodySchema }), asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(getCurrentAdmin));

export default router;
