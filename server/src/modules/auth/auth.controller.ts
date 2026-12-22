import { Request, Response } from 'express';
import {
  changePassword,
  loginUser,
  logoutUser,
  refreshAccessToken,
  requestPasswordReset,
  resetPassword,
  verifyResetToken,
} from './auth.services.ts';
import {
  changePasswordValidator,
  forgotPasswordValidator,
  loginValidator,
  resetPasswordValidator,
  sessionIdParamsValidator,
  verifyResetTokenValidator,
} from './auth.validator.ts';
import { listMySessions, revokeAllSessions, revokeMySession } from './auth.sessions.ts';

// Validation, AppError and unexpected errors are all shaped by middlewares/errorHandler.ts.

export const loginUserController = async (req: Request, res: Response) => {
  const { email, password, remember } = loginValidator.parse(req.body);
  const { data } = await loginUser(email, password, remember, req);

  res.status(200).json({ status: "200", success: "true", data });
};

/** Ends this device's session on the server. Succeeds even if it already ended. */
export const logOutController = async (req: Request, res: Response) => {
  await logoutUser(req.headers.authorization);
  res.status(200).json({ success: true, message: "Signed out" });
};

export const refreshAccessTokenController = async (req: Request, res: Response) => {
  try {
    const newToken = await refreshAccessToken(req.headers.authorization!);
    res.json({ accessToken: newToken });
  } catch {
    res.status(403).json({
      status: 403,
      code: "AUTH_INVALID_REFRESH_TOKEN",
      message: "Invalid refresh token",
      detail: null,
    });
  }
};

export const changePasswordController = async (req: Request, res: Response) => {
  const { current_password, new_password } = changePasswordValidator.parse(req.body);

  const { signedOut } = await changePassword(
    req.user!.id,
    req.sessionId,
    current_password,
    new_password
  );

  res.status(200).json({
    status: 200,
    code: "PASSWORD_CHANGED",
    message: "Password changed successfully",
    detail: { signedOutSessions: signedOut },
  });
};

/* ---------- Forgot / reset password (no sign-in) ---------- */

export const FORGOT_PASSWORD_MESSAGE =
  "If an account exists for that email, we've sent a link to reset the password.";

export const forgotPasswordController = async (req: Request, res: Response) => {
  const { email } = forgotPasswordValidator.parse(req.body);
  await requestPasswordReset(email);

  // Same answer whether or not the account exists.
  res.status(200).json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
};

export const verifyResetTokenController = async (req: Request, res: Response) => {
  const { token } = verifyResetTokenValidator.parse(req.body);
  const data = await verifyResetToken(token);
  res.status(200).json({ success: true, data });
};

export const resetPasswordController = async (req: Request, res: Response) => {
  const { token, password } = resetPasswordValidator.parse(req.body);
  const data = await resetPassword(token, password);
  res.status(200).json({
    success: true,
    message: "Your password has been reset. Sign in with your new password.",
    data,
  });
};

/* ---------- Sessions (Settings → Security) ---------- */

export const listSessionsController = async (req: Request, res: Response) => {
  const data = await listMySessions(req.user!.id, req.sessionId!);
  res.status(200).json({ success: true, data });
};

export const revokeSessionController = async (req: Request, res: Response) => {
  const { id } = sessionIdParamsValidator.parse(req.params);
  await revokeMySession(req.user!.id, id);
  res.status(200).json({ success: true, message: "Device signed out" });
};

export const revokeOtherSessionsController = async (req: Request, res: Response) => {
  const count = await revokeAllSessions(req.user!.id, "SIGNED_OUT_REMOTELY", req.sessionId);
  res.status(200).json({ success: true, data: { signedOut: count } });
};
