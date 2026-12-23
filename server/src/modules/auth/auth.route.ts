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

authRouter.post('/login', loginIpLimiter, loginAccountLimiter, loginUserController);

authRouter.post('/logout', logOutController);

authRouter.post('/refresh', refreshAccessTokenController);

authRouter.post('/change-password', authenticate, changePasswordController);

authRouter.post('/forgot-password', passwordResetIpLimiter, forgotPasswordEmailLimiter, forgotPasswordController);

authRouter.post('/reset-password/verify', passwordResetIpLimiter, verifyResetTokenController);

authRouter.post('/reset-password', passwordResetIpLimiter, resetPasswordController);

// The signed-in person's own devices.
authRouter.get('/sessions', authenticate, listSessionsController);
authRouter.post('/sessions/revoke-others', authenticate, revokeOtherSessionsController);
authRouter.delete('/sessions/:id', authenticate, revokeSessionController);

export default authRouter;
