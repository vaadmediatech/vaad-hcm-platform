import { z } from "zod";

/**
 * The password rule everywhere a password is chosen. bcrypt only reads the first
 * 72 bytes, so longer passwords are refused rather than silently truncated.
 */
export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 characters")
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), "Use at least one letter and one number");

export const loginValidator = z.object({
  email: z.string().trim().min(1, "Email is required").max(255),
  password: z.string().min(1, "Password is required").max(200),
  remember: z.boolean().optional().default(false),
});

export const changePasswordValidator = z
  .object({
    current_password: z.string().min(1, "Current password is required"),
    new_password: newPasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  })
  .refine((data) => data.new_password !== data.current_password, {
    message: "Choose a password different from your current one",
    path: ["new_password"],
  });

export const forgotPasswordValidator = z.object({
  email: z.email("Enter a valid email address").trim().max(255),
});

/* Reset tokens are 32 random bytes, base64url: 43 characters. */
const resetToken = z.string().trim().min(20, "Invalid reset link").max(200, "Invalid reset link");

export const verifyResetTokenValidator = z.object({ token: resetToken });

export const resetPasswordValidator = z
  .object({
    token: resetToken,
    password: newPasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const sessionIdParamsValidator = z.object({ id: z.uuid("Invalid session") });

export type ChangePasswordInput = z.infer<typeof changePasswordValidator>;
