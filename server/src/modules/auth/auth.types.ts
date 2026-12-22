import "express";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: "admin" | "hr" | "manager" | "employee";
        email: string;
      };
      /** The AuthSession of the signed-in device (set by `authenticate`). */
      sessionId?: string;
    }
  }
}


export {};