import { NextFunction, Request, Response } from "express";

type AuthUser = {
  id: string;
  email: string;
  role: string;
};


export const requireRoles = (...roles: string[]) => {

  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: "You do not have permission for this action",
      });
    }

    next();
  };

};

/**
 * Blocks users with one of `roles` from acting on their own record, where the
 * target employee ID is in route param `param`. E.g. HR may change other
 * employees' salaries but not their own.
 */
export const forbidSelfForRoles = (param: string, ...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (
      req.user &&
      roles.includes(req.user.role) &&
      req.params[param] === req.user.id
    ) {
      return res.status(403).json({
        success: false,
        status: 403,
        code: "SELF_EDIT_FORBIDDEN",
        message: "You cannot make this change to your own record",
        detail: null,
      });
    }

    next();
  };
};