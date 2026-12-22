import { Request, Response } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const tooManyAttempts = (_req: Request, res: Response) => {
    res.status(429).json({
        success: false,
        status: 429,
        code: "TOO_MANY_LOGIN_ATTEMPTS",
        message: "Too many failed login attempts. Please try again in 15 minutes.",
        detail: null,
    });
};

const clientIpKey = (req: Request) => `ip:${ipKeyGenerator(req.ip ?? "unknown")}`;

const normalizedEmail = (req: Request): string | null => {
    const email = req.body?.email;
    return typeof email === "string" && email.trim()
        ? email.trim().toLowerCase()
        : null;
};

/**
 * Per-account limit: stops password guessing against one email, and does not
 * depend on IP addresses, so it works even behind a misconfigured proxy.
 * Only failed attempts count (successful logins are skipped).
 */
export const loginAccountLimiter = rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => {
        const email = normalizedEmail(req);
        return email ? `email:${email}` : clientIpKey(req);
    },
    handler: tooManyAttempts,
});

/**
 * Per-IP limit: stops one source from spraying guesses across many accounts.
 * Looser than the per-account limit so offices sharing one IP aren't blocked.
 */
export const loginIpLimiter = rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: clientIpKey,
    handler: tooManyAttempts,
});

/* ---------- Password reset ---------- */

const tooManyResetRequests = (_req: Request, res: Response) => {
    res.status(429).json({
        success: false,
        status: 429,
        code: "TOO_MANY_RESET_REQUESTS",
        message: "Too many password reset attempts. Please wait a while and try again.",
        detail: null,
    });
};

/** Per email: at most 3 reset emails an hour, so nobody can flood an inbox. */
export const forgotPasswordEmailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => {
        const email = normalizedEmail(req);
        return email ? `reset-email:${email}` : `reset-${clientIpKey(req)}`;
    },
    handler: tooManyResetRequests,
});

/** Per IP: limits reset requests across many addresses and guessing of reset links. */
export const passwordResetIpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `reset-${clientIpKey(req)}`,
    handler: tooManyResetRequests,
});
