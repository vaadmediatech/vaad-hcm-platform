import { NotificationType } from "@prisma/client";
import { z } from "zod";

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  type: z.enum(NotificationType).optional(),
});

export const notificationIdParamsSchema = z.object({
  id: z.string().min(1),
});
