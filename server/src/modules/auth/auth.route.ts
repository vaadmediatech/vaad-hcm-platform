import { Router } from 'express';
import {
  changePasswordController,
  loginUserController,
  logOutController,
  refreshAccessTokenController
} from './auth.controller.ts';
import { authenticate } from '../../middlewares/auth.ts';
import { loginAccountLimiter, loginIpLimiter } from '../../middlewares/rateLimit.ts';

const authRouter = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Login user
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
 *     responses:
 *       200:
 *         description: Login successful
 */
authRouter.post('/login', loginIpLimiter, loginAccountLimiter, loginUserController);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Logout successful
 */
authRouter.post('/logout', logOutController);

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Token refreshed
 */
authRouter.post('/refresh', refreshAccessTokenController);

authRouter.post('/change-password', authenticate, changePasswordController);

export default authRouter;