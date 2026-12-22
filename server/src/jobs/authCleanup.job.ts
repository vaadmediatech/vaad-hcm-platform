import cron from "node-cron";
import prisma from "../config/prisma.ts";

/** Ended sessions and reset links are kept this long (for "recent activity" and support), then deleted. */
const KEEP_DAYS = 30;

/*
 * Daily at 03:10: delete sessions and password-reset links that expired or ended
 * more than 30 days ago. Safe to run twice: the second run finds nothing to delete.
 */
export const authCleanupJob = async () => {
  const cutoff = new Date(Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000);

  try {
    const [sessions, tokens] = await prisma.$transaction([
      prisma.authSession.deleteMany({
        where: { OR: [{ expiresAt: { lt: cutoff } }, { revokedAt: { lt: cutoff } }] },
      }),
      prisma.passwordResetToken.deleteMany({
        where: { OR: [{ expiresAt: { lt: cutoff } }, { usedAt: { lt: cutoff } }] },
      }),
    ]);

    if (sessions.count || tokens.count) {
      console.log(`Auth cleanup: removed ${sessions.count} session(s) and ${tokens.count} reset link(s).`);
    }
  } catch (error) {
    console.error("Auth cleanup job failed:", error);
  }
};

cron.schedule("10 3 * * *", authCleanupJob);
