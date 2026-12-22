import prisma from "../../config/prisma.ts";
import { createNotifications, getHrRecipientIds, notifySafely } from "../notifications/notification.service.ts";

/**
 * Notifications for the departments module. Every function here is fire-and-forget:
 * it runs after the change has been saved and never throws (see notifySafely).
 *
 * Rules:
 * - The person who made the change is never notified about it.
 * - Only admin and HR can open department pages, so they get a link to the
 *   department; everyone else gets a link to their own profile (or none).
 */

type Department = { id: string; name: string; manager_id: string | null };

const fullName = (person: { first_name: string; last_name: string } | null | undefined) =>
    person ? `${person.first_name} ${person.last_name}` : "Someone";

const actorName = async (actorId: string) =>
    fullName(
        await prisma.employee.findUnique({
            where: { id: actorId },
            select: { first_name: true, last_name: true },
        })
    );

/** Active (or not-yet-confirmed) people assigned to the department. */
const memberIds = async (departmentId: string) => {
    const rows = await prisma.employeeDepartment.findMany({
        where: {
            department_id: departmentId,
            employee: { status: { in: ["active", "unconfirmed"] } },
        },
        select: { employee_id: true },
    });
    return rows.map((row) => row.employee_id);
};

/**
 * Sends one message to several people, minus the actor. Admin/HR get the
 * department link; others get `otherLink` (which may be null).
 */
const send = async (
    recipientIds: Array<string | null | undefined>,
    actorId: string,
    message: { title: string; message: string },
    departmentId: string,
    otherLink: string | null = "/profile"
) => {
    const ids = [...new Set(recipientIds.filter((id): id is string => !!id && id !== actorId))];
    if (!ids.length) return;

    const people = await prisma.employee.findMany({
        where: { id: { in: ids } },
        select: { id: true, role: true },
    });
    const staff = people.filter((p) => p.role === "admin" || p.role === "hr").map((p) => p.id);
    const others = people.filter((p) => p.role !== "admin" && p.role !== "hr").map((p) => p.id);

    await createNotifications(staff, { ...message, type: "DEPARTMENT", link: `/departments/${departmentId}` });
    await createNotifications(others, { ...message, type: "DEPARTMENT", link: otherLink });
};

export const notifyDepartmentCreated = (department: Department, actorId: string) =>
    notifySafely(async () => {
        const who = await actorName(actorId);
        await send(await getHrRecipientIds(), actorId, {
            title: "New department",
            message: `${who} created the ${department.name} department.`,
        }, department.id);
    });

type DepartmentChanges = {
    before: Department & { status: string; description: string | null };
    after: Department & { status: string; description: string | null };
    /** Profile fields (purpose, responsibilities, KPIs…) that were sent in the update. */
    profileChanged: boolean;
};

/**
 * Renames and status changes go to members, the manager and admin/HR.
 * Description or profile edits only go to the department's manager.
 */
export const notifyDepartmentUpdated = (
    { before, after, profileChanged }: DepartmentChanges,
    actorId: string
) =>
    notifySafely(async () => {
        const renamed = before.name !== after.name;
        const statusChanged = before.status !== after.status;
        const detailsChanged = profileChanged || (before.description ?? "") !== (after.description ?? "");
        if (!renamed && !statusChanged && !detailsChanged) return;

        const who = await actorName(actorId);

        if (renamed || statusChanged) {
            const everyone = [...(await memberIds(after.id)), after.manager_id, ...(await getHrRecipientIds())];

            if (renamed) {
                await send(everyone, actorId, {
                    title: "Department renamed",
                    message: `${before.name} is now called ${after.name}. Renamed by ${who}.`,
                }, after.id);
            }

            if (statusChanged) {
                const active = after.status === "active";
                await send(everyone, actorId, {
                    title: active ? "Department reactivated" : "Department deactivated",
                    message: active
                        ? `${who} reactivated ${after.name}.`
                        : `${who} deactivated ${after.name}. It is kept for records but no longer used for new assignments.`,
                }, after.id);
            }
        }

        if (detailsChanged && !renamed && !statusChanged) {
            await send([after.manager_id], actorId, {
                title: "Department profile updated",
                message: `${who} updated the details of ${after.name}, which you manage.`,
            }, after.id);
        }
    });

/** New manager, previous manager, the members and admin/HR each get a message that fits them. */
export const notifyManagerChanged = (
    department: { id: string; name: string },
    newManagerId: string | null,
    previousManagerId: string | null,
    actorId: string
) =>
    notifySafely(async () => {
        if (newManagerId === previousManagerId) return;

        const who = await actorName(actorId);
        const newManager = newManagerId
            ? await prisma.employee.findUnique({
                where: { id: newManagerId },
                select: { first_name: true, last_name: true },
            })
            : null;

        if (newManagerId) {
            await send([newManagerId], actorId, {
                title: "You now lead a department",
                message: `${who} made you the manager of ${department.name}.`,
            }, department.id);
        }

        if (previousManagerId) {
            await send([previousManagerId], actorId, {
                title: "Department manager changed",
                message: newManager
                    ? `You are no longer the manager of ${department.name}; ${fullName(newManager)} has taken over.`
                    : `You are no longer the manager of ${department.name}.`,
            }, department.id);
        }

        const others = [...(await memberIds(department.id)), ...(await getHrRecipientIds())].filter(
            (id) => id !== newManagerId && id !== previousManagerId
        );
        await send(others, actorId, {
            title: newManager ? "New department manager" : "Department has no manager",
            message: newManager
                ? `${fullName(newManager)} now manages ${department.name}.`
                : `${department.name} no longer has a manager.`,
        }, department.id);
    });

/**
 * Someone joined or left departments (membership lives on the employee record).
 * The employee and each department's manager are told; the actor is skipped.
 */
export const notifyMembershipChanged = (
    employee: { id: string; first_name: string; last_name: string },
    addedIds: string[],
    removedIds: string[],
    actorId: string
) =>
    notifySafely(async () => {
        if (!addedIds.length && !removedIds.length) return;

        const departments = await prisma.department.findMany({
            where: { id: { in: [...addedIds, ...removedIds] } },
            select: { id: true, name: true, manager_id: true },
        });
        const name = fullName(employee);

        for (const department of departments) {
            const added = addedIds.includes(department.id);

            await send([employee.id], actorId, {
                title: added ? "Added to a department" : "Removed from a department",
                message: added
                    ? `You are now part of ${department.name}.`
                    : `You are no longer part of ${department.name}.`,
            }, department.id);

            if (department.manager_id && department.manager_id !== employee.id) {
                await send([department.manager_id], actorId, {
                    title: added ? "New team member" : "Team member left",
                    message: added
                        ? `${name} joined ${department.name}.`
                        : `${name} is no longer in ${department.name}.`,
                }, department.id, null);
            }
        }
    });
