import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { MulterError } from "multer";
import { ZodError, z } from "zod";
import { AppError } from "../errors/appError.ts";

type ErrorBody = {
  status: number;
  code: string;
  message: string;
  detail?: unknown;
};

// Translate known library errors into proper client errors instead of 500s.
const toErrorBody = (error: unknown): ErrorBody | null => {
  if (error instanceof AppError) {
    return {
      status: error.status,
      code: error.code,
      message: error.message,
      detail: error.detail,
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid request data",
      detail: z.treeifyError(error),
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return {
          status: 409,
          code: "CONFLICT",
          message: "A record with these details already exists",
          detail: error.meta?.target ?? null,
        };
      case "P2025":
        return { status: 404, code: "NOT_FOUND", message: "Record not found" };
      case "P2003":
        return {
          status: 409,
          code: "RELATED_RECORD_CONFLICT",
          message: "This action conflicts with related records",
        };
    }
  }

  if (error instanceof MulterError) {
    return {
      status: error.code === "LIMIT_FILE_SIZE" ? 413 : 400,
      code: error.code,
      message: error.code === "LIMIT_FILE_SIZE" ? "File is too large" : error.message,
    };
  }

  // Malformed JSON body from express.json()
  if (error instanceof SyntaxError && "body" in error) {
    return { status: 400, code: "INVALID_JSON", message: "Malformed JSON body" };
  }

  return null;
};

export const errorHandler: ErrorRequestHandler = (
  error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const body = toErrorBody(error);

  if (!body || body.status >= 500) {
    console.error("========== ERROR ==========");
    console.error("Route:", req.method, req.originalUrl);
    console.error(error);
    console.error("===========================");
  }

  if (body) {
    return res.status(body.status).json({
      success: false,
      status: body.status,
      code: body.code,
      message: body.message,
      detail: body.detail ?? null,
    });
  }

  return res.status(500).json({
    success: false,
    status: 500,
    code: "SERVER_ERROR",
    message: "Internal server error",
    detail: null,
  });
};
