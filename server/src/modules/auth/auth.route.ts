import { Router } from 'express';
import {
  changePasswordController,
  forgotPasswordController,
  listSessionsController,
  loginUserController,
  logOutController,
  refreshAccessTokenController,
  resetPasswordController,
  revokeOtherSessionsController,
  revokeSessionController,
  verifyResetTokenController,
} from './auth.controller.ts';
import { authenticate } from '../../middlewares/auth.ts';
import {
  forgotPasswordEmailLimiter,
  loginAccountLimiter,
  loginIpLimiter,
  passwordResetIpLimiter,
} from '../../middlewares/rateLimit.ts';

const authRouter = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Sign in and start a session
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: admin@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *               remember:
 *                 type: boolean
 *                 description: Keep the session for 30 days instead of 12 hours.
 *     responses:
 *       200:
 *         description: Login successful
 */
authRouter.post('/login', loginIpLimiter, loginAccountLimiter, loginUserController);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     summary: End this device's session on the server
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Signed out (also when the session had already ended)
 */
authRouter.post('/logout', logOutController);

authRouter.post('/refresh', refreshAccessTokenController);

authRouter.post('/change-password', authenticate, changePasswordController);

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     summary: Email a password reset link
 *     description: Always answers 200 with the same message, whether or not the account exists.
 *     tags:
 *       - Auth
 */
authRouter.post('/forgot-password', passwordResetIpLimiter, forgotPasswordEmailLimiter, forgotPasswordController);

/**
 * @openapi
 * /api/auth/reset-password/verify:
 *   post:
 *     summary: Check a reset link before asking for a new password
 *     tags:
 *       - Auth
 */
authRouter.post('/reset-password/verify', passwordResetIpLimiter, verifyResetTokenController);

/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     summary: Set a new password from a reset link and sign out every device
 *     tags:
 *       - Auth
 */
authRouter.post('/reset-password', passwordResetIpLimiter, resetPasswordController);

// The signed-in person's own devices.
authRouter.get('/sessions', authenticate, listSessionsController);
authRouter.post('/sessions/revoke-others', authenticate, revokeOtherSessionsController);
authRouter.delete('/sessions/:id', authenticate, revokeSessionController);

export default authRouter;
