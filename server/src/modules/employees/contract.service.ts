import prisma from "../../config/prisma.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { FIXED_TERM_TYPES } from "./employee.validator.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date as stored in @db.Date columns (midnight UTC of the local calendar day). */
export const todayAsDbDate = (now = new Date()) =>
  new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

export const daysUntil = (date: Date, today = todayAsDbDate()) =>
  Math.round((date.getTime() - today.getTime()) / DAY_MS);

/** Staff who are still working and whose contract or internship end date is set. */
const currentFixedTermWhere = {
  employment_type: { in: [...FIXED_TERM_TYPES] },
  status: { in: ["active", "unconfirmed"] },
  contract_end_date: { not: null },
};

/*
 * Contract and intern staff ending within `days` days, plus any whose end date has
 * already passed while they are still active (so HR can renew or record the exit).
 */
export const getContractsEnding = async ({
  days,
  managerId,
}: {
  days: number;
  /** Set for managers: only their direct reports. */
  managerId?: string;
}) => {
  const today = todayAsDbDate();
  const windowEnd = new Date(today.getTime() + days * DAY_MS);

  const employees = await prisma.employee.findMany({
    where: {
      ...currentFixedTermWhere,
      contract_end_date: { lte: windowEnd },
      ...(managerId ? { manager_id: managerId } : {}),
    },
    orderBy: { contract_end_date: "asc" },
    select: {
      id: true,
      first_name: true,
      last_name: true,
      job_title: true,
      avatar_url: true,
      employment_type: true,
      contract_end_date: true,
    },
  });

  return Promise.all(
    employees.map(async (employee) => ({
      id: employee.id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      job_title: employee.job_title,
      avatar_url: await getAvatarUrl(employee.avatar_url),
      employment_type: employee.employment_type,
      contract_end_date: employee.contract_end_date,
      days_left: daysUntil(employee.contract_end_date!, today),
    }))
  );
};

/** Used by the reminder job: every current fixed-term employee with their manager. */
export const getCurrentFixedTermStaff = () =>
  prisma.employee.findMany({
    where: currentFixedTermWhere,
    select: {
      id: true,
      first_name: true,
      last_name: true,
      manager_id: true,
      employment_type: true,
      contract_end_date: true,
    },
  });
