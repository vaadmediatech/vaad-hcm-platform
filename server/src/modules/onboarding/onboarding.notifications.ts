import prisma from "../../config/prisma.ts";
import { createNotifications, getHrRecipientIds, notifySafely } from "../notifications/notification.service.ts";

/*
 * Onboarding notifications. All are sent after the change is saved and never throw.
 * The new hire is linked to their checklist; HR and the manager to the team view.
 */

const formatDay = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const teamLink = (employeeId: string) => `/onboarding?tab=team&employee=${employeeId}`;

const loadRun = (employeeId: string) =>
  prisma.onboardingAssignment.findUnique({
    where: { employeeId },
    select: {
      dueDate: true,
      employee: { select: { id: true, first_name: true, last_name: true, manager_id: true } },
    },
  });

/** The new hire and their manager. The person who started it is not notified. */
export const notifyOnboardingStarted = (employeeId: string, actorId: string) =>
  notifySafely(async () => {
    const run = await loadRun(employeeId);
    if (!run) return;
    const { employee } = run;
    const name = `${employee.first_name} ${employee.last_name}`;

    if (employee.id !== actorId) {
      await createNotifications([employee.id], {
        type: "ONBOARDING",
        title: "Welcome! Your onboarding is ready",
        message: `Work through your onboarding materials by ${formatDay(run.dueDate)}.`,
        link: "/onboarding",
      });
    }

    if (employee.manager_id && employee.manager_id !== actorId && employee.manager_id !== employee.id) {
      await createNotifications([employee.manager_id], {
        type: "ONBOARDING",
        title: "A team member started onboarding",
        message: `${name} has onboarding to finish by ${formatDay(run.dueDate)}. You can follow their progress.`,
        link: teamLink(employee.id),
      });
    }
  });

/** The new hire, their manager and admin/HR. */
export const notifyOnboardingCompleted = (employeeId: string) =>
  notifySafely(async () => {
    const run = await loadRun(employeeId);
    if (!run) return;
    const { employee } = run;
    const name = `${employee.first_name} ${employee.last_name}`;

    await createNotifications([employee.id], {
      type: "ONBOARDING",
      title: "Onboarding complete",
      message: "You've finished all your required onboarding. Welcome to the team!",
      link: "/onboarding",
    });

    const others = [...(await getHrRecipientIds()), employee.manager_id].filter(
      (id): id is string => !!id && id !== employee.id
    );
    await createNotifications(others, {
      type: "ONBOARDING",
      title: "Onboarding completed",
      message: `${name} has finished their onboarding.`,
      link: teamLink(employee.id),
    });
  });
