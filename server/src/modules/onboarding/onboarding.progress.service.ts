import { OnboardingMaterial, OnboardingProgress, Prisma } from "@prisma/client";

import prisma from "../../config/prisma.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import { assertCanAccessEmployee } from "../../utils/access.ts";
import { daysUntil, todayAsDbDate } from "../employees/contract.service.ts";
import { User } from "../employees/employee.service.ts";
import {
  notifyOnboardingCompleted,
  notifyOnboardingStarted,
} from "./onboarding.notifications.ts";
import { presentMaterial } from "./onboarding.service.ts";

/*
 * Onboarding runs: one per employee. The plan is the live library: every active
 * material counts, so a material added later shows up for people still onboarding.
 * Required materials decide completion; once a run is completed it stays completed.
 */

/** Days a new hire has to finish onboarding. */
export const ONBOARDING_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
const WORKING_STATUSES = ["active", "unconfirmed"];

export type ItemStatus = "not_started" | "opened" | "completed" | "signed";

const itemStatus = (material: Pick<OnboardingMaterial, "requiresAcknowledgement">, progress?: Partial<OnboardingProgress> | null): ItemStatus => {
  if (progress?.acknowledgedAt) return "signed";
  if (progress?.completedAt && !material.requiresAcknowledgement) return "completed";
  if (progress?.openedAt || progress?.completedAt) return "opened";
  return "not_started";
};

const isDone = (material: Pick<OnboardingMaterial, "requiresAcknowledgement">, progress?: Partial<OnboardingProgress> | null) => {
  const status = itemStatus(material, progress);
  return status === "completed" || status === "signed";
};

const activeMaterials = () =>
  prisma.onboardingMaterial.findMany({
    where: { isActive: true },
    orderBy: [{ section: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

type RequiredMaterial = Pick<OnboardingMaterial, "id" | "isRequired" | "requiresAcknowledgement">;

/** Counts required materials done. With no required materials, a run counts as 100%. */
const summarise = (
  materials: RequiredMaterial[],
  progress: Array<Partial<OnboardingProgress> & { materialId: string }>
) => {
  const byMaterial = new Map(progress.map((row) => [row.materialId, row]));
  const required = materials.filter((material) => material.isRequired);
  const done = required.filter((material) => isDone(material, byMaterial.get(material.id))).length;
  const total = required.length;
  return { done, total, percent: total === 0 ? 100 : Math.round((done / total) * 100) };
};

const timing = (assignment: { dueDate: Date; status: string }) => {
  const daysLeft = daysUntil(assignment.dueDate, todayAsDbDate());
  return { daysLeft, overdue: assignment.status === "IN_PROGRESS" && daysLeft < 0 };
};

const lastActivity = (progress: Array<Partial<OnboardingProgress>>) => {
  const times = progress
    .flatMap((row) => [row.openedAt, row.completedAt, row.acknowledgedAt])
    .filter((value): value is Date => value instanceof Date)
    .map((value) => value.getTime());
  return times.length ? new Date(Math.max(...times)) : null;
};

const personSelect = {
  id: true,
  first_name: true,
  last_name: true,
  middle_name: true,
  job_title: true,
  avatar_url: true,
  status: true,
  hire_date: true,
  manager_id: true,
  departments: { select: { department: { select: { id: true, name: true } } } },
} satisfies Prisma.EmployeeSelect;

type Person = Prisma.EmployeeGetPayload<{ select: typeof personSelect }>;

const presentPerson = async (person: Person) => ({
  id: person.id,
  first_name: person.first_name,
  last_name: person.last_name,
  job_title: person.job_title,
  status: person.status,
  avatar_url: await getAvatarUrl(person.avatar_url),
  departments: person.departments.map((row) => row.department),
});

// ---------------------------------------------------------------------------
// Detail: one person's checklist (used by "My onboarding" and by HR/managers)
// ---------------------------------------------------------------------------

const buildChecklist = async (employeeId: string) => {
  const assignment = await prisma.onboardingAssignment.findUnique({
    where: { employeeId },
    include: { progress: true, employee: { select: personSelect } },
  });
  if (!assignment) return null;

  const materials = await activeMaterials();
  const byMaterial = new Map(assignment.progress.map((row) => [row.materialId, row]));

  const items = await Promise.all(
    materials.map(async (material) => {
      const progress = byMaterial.get(material.id);
      return {
        material: await presentMaterial(material),
        status: itemStatus(material, progress),
        openedAt: progress?.openedAt ?? null,
        completedAt: progress?.completedAt ?? null,
        acknowledgedAt: progress?.acknowledgedAt ?? null,
        acknowledgedName: progress?.acknowledgedName ?? null,
      };
    })
  );

  return {
    id: assignment.id,
    employee: await presentPerson(assignment.employee),
    startDate: assignment.startDate,
    dueDate: assignment.dueDate,
    status: assignment.status,
    completedAt: assignment.completedAt,
    ...timing(assignment),
    ...summarise(materials, assignment.progress),
    lastActivityAt: lastActivity(assignment.progress),
    items,
  };
};

export const getMyOnboarding = (user: User) => buildChecklist(user.id);

export const getEmployeeOnboarding = async (user: User, employeeId: string) => {
  await assertCanAccessEmployee(user, employeeId);
  // null = not onboarding (a normal state, not an error).
  return buildChecklist(employeeId);
};

// ---------------------------------------------------------------------------
// The employee working through their checklist
// ---------------------------------------------------------------------------

const findOwnRun = async (user: User, materialId: string) => {
  const [assignment, material] = await Promise.all([
    prisma.onboardingAssignment.findUnique({ where: { employeeId: user.id } }),
    prisma.onboardingMaterial.findUnique({ where: { id: materialId } }),
  ]);
  if (!material || !material.isActive) throw new AppError("Onboarding material not found", 404, "MATERIAL_NOT_FOUND");
  if (!assignment) throw new AppError("You don't have onboarding to complete", 404, "ONBOARDING_NOT_FOUND");
  return { assignment, material };
};

/** Marks the run completed (and tells people) once every required material is done. */
const completeIfFinished = async (assignmentId: string) => {
  const assignment = await prisma.onboardingAssignment.findUnique({
    where: { id: assignmentId },
    include: { progress: true },
  });
  if (!assignment || assignment.status === "COMPLETED") return;

  const materials = await activeMaterials();
  const { done, total } = summarise(materials, assignment.progress);
  if (total === 0 || done < total) return;

  // Guarded update: if two requests finish at once, only one sends the notifications.
  const { count } = await prisma.onboardingAssignment.updateMany({
    where: { id: assignmentId, status: "IN_PROGRESS" },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
  if (count === 1) await notifyOnboardingCompleted(assignment.employeeId);
};

/** Records that the employee opened a material. Without an onboarding run it does nothing. */
export const markMaterialOpened = async (user: User, materialId: string) => {
  const assignment = await prisma.onboardingAssignment.findUnique({ where: { employeeId: user.id } });
  if (!assignment) return null;

  const material = await prisma.onboardingMaterial.findUnique({ where: { id: materialId }, select: { isActive: true } });
  if (!material?.isActive) throw new AppError("Onboarding material not found", 404, "MATERIAL_NOT_FOUND");

  return prisma.onboardingProgress.upsert({
    where: { assignmentId_materialId: { assignmentId: assignment.id, materialId } },
    create: { assignmentId: assignment.id, materialId, openedAt: new Date() },
    update: {},
  }).then(async (row) =>
    row.openedAt ? row : prisma.onboardingProgress.update({ where: { id: row.id }, data: { openedAt: new Date() } })
  );
};

export const markMaterialComplete = async (user: User, materialId: string) => {
  const { assignment, material } = await findOwnRun(user, materialId);

  if (material.requiresAcknowledgement) {
    throw new AppError("This material needs your sign-off to complete", 400, "ACKNOWLEDGEMENT_REQUIRED");
  }

  const now = new Date();
  await prisma.onboardingProgress.upsert({
    where: { assignmentId_materialId: { assignmentId: assignment.id, materialId } },
    create: { assignmentId: assignment.id, materialId, openedAt: now, completedAt: now },
    update: { completedAt: now },
  });

  await completeIfFinished(assignment.id);
  return buildChecklist(user.id);
};

/** Undo "mark as done". Sign-offs cannot be undone. */
export const undoMaterialComplete = async (user: User, materialId: string) => {
  const { assignment, material } = await findOwnRun(user, materialId);

  const progress = await prisma.onboardingProgress.findUnique({
    where: { assignmentId_materialId: { assignmentId: assignment.id, materialId } },
  });
  if (progress?.acknowledgedAt || material.requiresAcknowledgement) {
    throw new AppError("A sign-off can't be undone. Ask HR if something is wrong.", 400, "SIGNOFF_FINAL");
  }
  if (assignment.status === "COMPLETED") {
    throw new AppError("Your onboarding is already complete", 400, "ONBOARDING_COMPLETED");
  }

  if (progress) {
    await prisma.onboardingProgress.update({ where: { id: progress.id }, data: { completedAt: null } });
  }
  return buildChecklist(user.id);
};

const normaliseName = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/** Sign-off: the employee confirms they have read and agree, typing their full name. */
export const acknowledgeMaterial = async (
  user: User,
  materialId: string,
  fullName: string,
  ip: string | undefined
) => {
  const { assignment, material } = await findOwnRun(user, materialId);
  if (!material.requiresAcknowledgement) {
    throw new AppError("This material doesn't need a sign-off; mark it as done instead", 400, "NO_ACKNOWLEDGEMENT");
  }

  const employee = await prisma.employee.findUnique({
    where: { id: user.id },
    select: { first_name: true, middle_name: true, last_name: true },
  });
  if (!employee) throw new AppError("Employee not found", 404, "EMPLOYEE_NOT_FOUND");

  const accepted = [
    `${employee.first_name} ${employee.last_name}`,
    `${employee.first_name} ${employee.middle_name ?? ""} ${employee.last_name}`,
    `${employee.last_name} ${employee.first_name}`,
  ].map(normaliseName);

  if (!accepted.includes(normaliseName(fullName))) {
    throw new AppError(
      `Type your full name as it appears on your profile: ${employee.first_name} ${employee.last_name}`,
      400,
      "NAME_MISMATCH"
    );
  }

  const existing = await prisma.onboardingProgress.findUnique({
    where: { assignmentId_materialId: { assignmentId: assignment.id, materialId } },
  });

  if (!existing?.acknowledgedAt) {
    const now = new Date();
    const signature = {
      acknowledgedAt: now,
      acknowledgedName: fullName.trim().replace(/\s+/g, " "),
      acknowledgedIp: ip?.slice(0, 64) ?? null,
      completedAt: now,
    };
    await prisma.onboardingProgress.upsert({
      where: { assignmentId_materialId: { assignmentId: assignment.id, materialId } },
      create: { assignmentId: assignment.id, materialId, openedAt: now, ...signature },
      update: { ...signature, openedAt: existing?.openedAt ?? now },
    });
    await completeIfFinished(assignment.id);
  }

  return buildChecklist(user.id);
};

// ---------------------------------------------------------------------------
// HR and managers: the list of people onboarding
// ---------------------------------------------------------------------------

export const listOnboardingAssignments = async (
  user: User,
  { status, search }: { status: "all" | "in_progress" | "overdue" | "completed"; search?: string }
) => {
  const employeeWhere: Prisma.EmployeeWhereInput = {
    ...(user.role === "manager" ? { manager_id: user.id } : {}),
    ...(search
      ? {
          OR: [
            { first_name: { contains: search, mode: "insensitive" } },
            { last_name: { contains: search, mode: "insensitive" } },
            { job_title: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  // Runs of people who have left are only shown under "completed" or "all".
  const where: Prisma.OnboardingAssignmentWhereInput = { employee: employeeWhere };

  const [assignments, materials] = await Promise.all([
    prisma.onboardingAssignment.findMany({
      where,
      include: {
        employee: { select: personSelect },
        progress: { select: { materialId: true, openedAt: true, completedAt: true, acknowledgedAt: true } },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    }),
    prisma.onboardingMaterial.findMany({
      where: { isActive: true },
      select: { id: true, isRequired: true, requiresAcknowledgement: true },
    }),
  ]);

  const rows = await Promise.all(
    assignments.map(async (assignment) => ({
      id: assignment.id,
      employee: await presentPerson(assignment.employee),
      startDate: assignment.startDate,
      dueDate: assignment.dueDate,
      status: assignment.status,
      completedAt: assignment.completedAt,
      ...timing(assignment),
      ...summarise(materials, assignment.progress),
      lastActivityAt: lastActivity(assignment.progress),
      working: WORKING_STATUSES.includes(assignment.employee.status),
    }))
  );

  const live = rows.filter((row) => row.status === "COMPLETED" || row.working);
  const summary = {
    inProgress: live.filter((row) => row.status === "IN_PROGRESS" && !row.overdue).length,
    overdue: live.filter((row) => row.overdue).length,
    completed: rows.filter((row) => row.status === "COMPLETED").length,
    dueThisWeek: live.filter((row) => row.status === "IN_PROGRESS" && row.daysLeft >= 0 && row.daysLeft <= 7).length,
    averagePercent: (() => {
      const running = live.filter((row) => row.status === "IN_PROGRESS");
      return running.length ? Math.round(running.reduce((sum, row) => sum + row.percent, 0) / running.length) : 0;
    })(),
  };

  const filtered = rows.filter((row) => {
    if (status === "completed") return row.status === "COMPLETED";
    if (status === "overdue") return row.overdue && row.working;
    if (status === "in_progress") return row.status === "IN_PROGRESS" && !row.overdue && row.working;
    return row.status === "COMPLETED" || row.working;
  });

  return { items: filtered, summary };
};

// ---------------------------------------------------------------------------
// HR: starting, changing and removing runs
// ---------------------------------------------------------------------------

const parseDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/**
 * Default start: the hire date when it is recent (or in the future), otherwise today,
 * so long-serving staff added to onboarding are not overdue on day one.
 */
const defaultStart = (hireDate: Date | null, today: Date) =>
  hireDate && hireDate.getTime() >= addDays(today, -ONBOARDING_DAYS).getTime() ? hireDate : today;

export const startOnboarding = async (
  actor: User,
  input: { employeeIds: string[]; startDate?: string; dueDate?: string }
) => {
  const today = todayAsDbDate();
  const ids = [...new Set(input.employeeIds)];

  const people = await prisma.employee.findMany({
    where: { id: { in: ids } },
    select: { id: true, status: true, hire_date: true, onboarding: { select: { id: true } } },
  });

  const started: string[] = [];
  const skipped: Array<{ employeeId: string; reason: string }> = [];

  for (const id of ids) {
    const person = people.find((p) => p.id === id);
    if (!person) {
      skipped.push({ employeeId: id, reason: "not_found" });
      continue;
    }
    if (person.onboarding) {
      skipped.push({ employeeId: id, reason: "already_onboarding" });
      continue;
    }
    if (!WORKING_STATUSES.includes(person.status)) {
      skipped.push({ employeeId: id, reason: "not_working" });
      continue;
    }

    const startDate = input.startDate ? parseDate(input.startDate) : defaultStart(person.hire_date, today);
    const dueDate = input.dueDate ? parseDate(input.dueDate) : addDays(startDate, ONBOARDING_DAYS);
    if (dueDate.getTime() < startDate.getTime()) {
      throw new AppError("The due date can't be before the start date", 400, "INVALID_DUE_DATE");
    }

    try {
      await prisma.onboardingAssignment.create({
        data: { employeeId: id, startDate, dueDate, assignedById: actor.id },
      });
      started.push(id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        skipped.push({ employeeId: id, reason: "already_onboarding" });
        continue;
      }
      throw error;
    }
  }

  for (const id of started) await notifyOnboardingStarted(id, actor.id);
  return { started, skipped };
};

/** Called when HR adds an employee. Never fails the employee creation. */
export const startOnboardingForNewHire = async (employeeId: string, actorId: string) => {
  try {
    await startOnboarding({ id: actorId, role: "hr" }, { employeeIds: [employeeId] });
  } catch (error) {
    console.error("Could not start onboarding for new hire:", error);
  }
};

export const updateOnboardingAssignment = async (employeeId: string, dueDate: string) => {
  const assignment = await prisma.onboardingAssignment.findUnique({ where: { employeeId } });
  if (!assignment) throw new AppError("This person has no onboarding yet", 404, "ONBOARDING_NOT_FOUND");

  const due = parseDate(dueDate);
  if (due.getTime() < assignment.startDate.getTime()) {
    throw new AppError("The due date can't be before the start date", 400, "INVALID_DUE_DATE");
  }

  await prisma.onboardingAssignment.update({ where: { id: assignment.id }, data: { dueDate: due } });
  return buildChecklist(employeeId);
};

/** Removes a run started by mistake. Refused once anything has been signed off. */
export const removeOnboardingAssignment = async (employeeId: string) => {
  const assignment = await prisma.onboardingAssignment.findUnique({
    where: { employeeId },
    include: { progress: { where: { acknowledgedAt: { not: null } }, select: { id: true } } },
  });
  if (!assignment) throw new AppError("This person has no onboarding yet", 404, "ONBOARDING_NOT_FOUND");
  if (assignment.progress.length > 0) {
    throw new AppError(
      "This person has already signed off policies, so their onboarding record is kept.",
      409,
      "HAS_SIGNOFFS"
    );
  }
  await prisma.onboardingAssignment.delete({ where: { id: assignment.id } });
};

/** People who could be put on onboarding: working staff without a run. */
export const listOnboardingCandidates = async (search?: string) => {
  const people = await prisma.employee.findMany({
    where: {
      status: { in: WORKING_STATUSES },
      onboarding: null,
      ...(search
        ? {
            OR: [
              { first_name: { contains: search, mode: "insensitive" } },
              { last_name: { contains: search, mode: "insensitive" } },
              { job_title: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: personSelect,
    orderBy: [{ hire_date: { sort: "desc", nulls: "last" } }, { first_name: "asc" }],
    take: 50,
  });
  return Promise.all(
    people.map(async (person) => ({ ...(await presentPerson(person)), hire_date: person.hire_date }))
  );
};
