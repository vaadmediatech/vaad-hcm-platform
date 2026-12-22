import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/appError.ts";
import { resolveSession } from "../modules/auth/auth.sessions.ts";

export interface AuthenticatedUser {
    id: string;
    email: string;
    role: "admin" | "manager" | "employee" | "hr";
}

const unauthorized = (res: Response, code: string, message: string) =>
    res.status(401).json({ success: false, status: 401, code, message, detail: null });

/**
 * Requires a valid bearer token whose server-side session is still active.
 * The 401 `code` says why it failed (SESSION_EXPIRED, SESSION_REVOKED,
 * SESSION_PASSWORD_CHANGED, AUTH_ACCOUNT_DISABLED, ...) so the client can explain it.
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
        return unauthorized(res, "AUTH_NO_TOKEN", "Please sign in to continue.");
    }

    try {
        const { user, sessionId } = await resolveSession(header.slice(7));
        req.user = user;
        req.sessionId = sessionId;
        next();
    } catch (error) {
        if (error instanceof AppError) {
            return unauthorized(res, error.code, error.message);
        }
        next(error);
    }
};
