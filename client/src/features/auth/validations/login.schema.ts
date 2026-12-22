import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address.").trim(),
  // Don't apply the new-password rules here: older passwords may not meet them.
  password: z.string().min(1, "Please enter your password.").max(200, "Password is too long."),
  remember: z.boolean(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
