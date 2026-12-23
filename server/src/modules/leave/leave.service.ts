import { Prisma } from "@prisma/client";
import prisma from "../../config/prisma.ts";
import { AppError } from "../../errors/appError.ts";
import { User } from "../employees/employee.service.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { assertCanAccessEmployee } from "../../utils/access.ts";
import { createNotification, createNotifications, getHrRecipientIds, notifySafely } from "../notifications/notification.service.ts";
import { activeEmployeeWhere, addDays, catchUpLeaveDays, countWorkingDays, ensureLeaveBalance, leaveToday, leaveYearOf } from "./leave.year.ts";
import { eligibilityPersonSelect, eligibilityProblem, isEligible, syncLeaveBalances } from "./leave.eligibility.ts";
import { CreateLeaveTypes, DeleteLeaveType, GetLeaveRequestsInput, LeaveBalanceFilters, SubmitLeaveRequestType, UpdateLeaveTypes } from "./leave.types.ts";

export const createLeaveTypes = async ({
    name,
    is_paid,
    carries_over,
    requires_document,
    max_carryover_days,
    default_days_per_year,
    eligible_genders,
    eligible_employment_types,
    min_service_months,
    user,
}: CreateLeaveTypes) => {
    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission for this action",
            403,
            "NOT_AUTHORIZED"
        );
    }

    if (!name || name.trim().length < 3) {
        throw new AppError(
            "Leave type name is required and must be at least 3 characters",
            400,
            "INVALID_NAME"
        );
    }

    const maxCarryover = max_carryover_days ?? 0;

    if (!carries_over && maxCarryover > 0) {
        throw new AppError(
            "max_carryover_days must be 0 when carries_over is false",
            400,
            "INVALID_CARRYOVER"
        );
    }

    if (is_paid === false && carries_over === true) {
        throw new AppError(
            "Unpaid leave cannot carry over days",
            400,
            "INVALID_POLICY"
        );
    }

    const normalizedName = name.trim();

    const existing = await prisma.leaveType.findFirst({
        where: {
            name: normalizedName,
        },
    });

    if (existing) {
        throw new AppError(
            "Leave type already exists",
            409,
            "DUPLICATE_LEAVE_TYPE"
        );
    }

    return await prisma.$transaction(async (tx) => {
        const leaveType = await tx.leaveType.create({
            data: {
                name: normalizedName,
                default_days_per_year: default_days_per_year ?? null,
                is_paid: is_paid ?? true,
                requires_document: requires_document ?? false,
                carries_over: carries_over ?? false,
                max_carryover_days: maxCarryover,
                eligible_genders: eligible_genders ?? [],
                eligible_employment_types: eligible_employment_types ?? [],
                min_service_months: min_service_months ?? 0,
            },
        });

        // Give every eligible current employee this year's allowance.
        await syncLeaveBalances(tx, { leaveTypeIds: [leaveType.id] });

        return leaveType;
    });

};

export const updateLeaveTypes = async ({
    id,
    name,
    is_paid,
    carries_over,
    requires_document,
    max_carryover_days,
    default_days_per_year,
    eligible_genders,
    eligible_employment_types,
    min_service_months,
    user,
}: UpdateLeaveTypes) => {
    // 1. Permission validation
    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission for this action.",
            403,
            "NOT_AUTHORIZED"
        );
    }

    return await prisma.$transaction(async (tx) => {
        // 2. Find existing leave type
        const existingLeaveType = await tx.leaveType.findUnique({
            where: { id },
        });

        if (!existingLeaveType) {
            throw new AppError(
                "Leave type not found.",
                404,
                "LEAVE_TYPE_NOT_FOUND"
            );
        }

        // 3. Validate and normalize name
        const normalizedName = name?.trim();

        if (normalizedName !== undefined && normalizedName.length < 3) {
            throw new AppError(
                "Leave type name must be at least 3 characters.",
                400,
                "INVALID_NAME"
            );
        }

        // 4. Check for duplicate name
        if (normalizedName !== undefined) {
            const duplicate = await tx.leaveType.findFirst({
                where: {
                    name: normalizedName,
                    id: { not: id },
                },
            });

            if (duplicate) {
                throw new AppError(
                    "Leave type already exists.",
                    409,
                    "DUPLICATE_LEAVE_TYPE"
                );
            }
        }

        // 5. Validate the final policy, including unchanged fields
        const nextIsPaid = is_paid ?? existingLeaveType.is_paid;
        const nextCarriesOver =
            carries_over ?? existingLeaveType.carries_over;

        const nextMaxCarryover =
            max_carryover_days ??
            existingLeaveType.max_carryover_days ??
            0;
        if (!nextCarriesOver && nextMaxCarryover > 0) {
            throw new AppError(
                "max_carryover_days must be 0 when carries_over is false.",
                400,
                "INVALID_CARRYOVER"
            );
        }

        if (!nextIsPaid && nextCarriesOver) {
            throw new AppError(
                "Unpaid leave cannot carry over days.",
                400,
                "INVALID_POLICY"
            );
        }

        // 6. Update leave type
        const updatedLeaveType = await tx.leaveType.update({
            where: { id },
            data: {
                ...(normalizedName !== undefined && {
                    name: normalizedName,
                }),
                ...(is_paid !== undefined && { is_paid }),
                ...(carries_over !== undefined && { carries_over }),
                ...(requires_document !== undefined && {
                    requires_document,
                }),
                ...(max_carryover_days !== undefined && {
                    max_carryover_days,
                }),
                ...(default_days_per_year !== undefined && {
                    default_days_per_year,
                }),
                ...(eligible_genders !== undefined && { eligible_genders }),
                ...(eligible_employment_types !== undefined && { eligible_employment_types }),
                ...(min_service_months !== undefined && { min_service_months }),
            },
        });

        // 7. When the yearly allowance changes, adjust this year's balances by the
        //    difference, so carry-over and days already used or booked are kept.
        //    Earlier years are history and stay as they were.
        if (default_days_per_year !== undefined) {
            const year = leaveYearOf(leaveToday());
            const delta = (default_days_per_year ?? 0) - (existingLeaveType.default_days_per_year ?? 0);

            if (delta !== 0) {
                await tx.leaveBalance.updateMany({
                    where: { leave_type_id: id, year },
                    data: { entitled_days: { increment: delta } },
                });
            }
        }

        // 8. Newly eligible people get a balance; untouched balances of people who
        //    no longer qualify are removed (used or booked ones are kept).
        await syncLeaveBalances(tx, { leaveTypeIds: [id] });

        return updatedLeaveType;
    });
};


export const deleteLeaveTypes = async ({
  id,
  user,
}: DeleteLeaveType) => {
  // 1. Permission validation
  if (user.role !== "admin" && user.role !== "hr") {
    throw new AppError(
      "You do not have permission to delete leave types.",
      403,
      "NOT_AUTHORIZED"
    );
  }

  return await prisma.$transaction(async (tx) => {
    // 2. Check whether leave type exists
    const leaveType = await tx.leaveType.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
      },
    });

    if (!leaveType) {
      throw new AppError(
        "Leave type not found.",
        404,
        "LEAVE_TYPE_NOT_FOUND"
      );
    }

    // 3. Check whether leave requests reference this leave type
    const leaveRequestCount = await tx.leaveRequest.count({
      where: {
        leave_type_id: id,
      },
    });

    if (leaveRequestCount > 0) {
      throw new AppError(
        "This leave type cannot be deleted because leave requests are associated with it. Deactivate it instead.",
        409,
        "LEAVE_TYPE_IN_USE"
      );
    }

    // 4. Delete associated employee balances
    await tx.leaveBalance.deleteMany({
      where: {
        leave_type_id: id,
      },
    });

    // 5. Delete leave type
    await tx.leaveType.delete({
      where: {
        id,
      },
    });

    return {
      id: leaveType.id,
      name: leaveType.name,
    };
  });
};

export const getLeaveTypes = async (id: string, user: { id: string; role: string }) => {

    const leave = await prisma.leaveType.findUnique({
        where: { id }
    })

    if (!leave) {
        throw new AppError("Leave not found", 404, "LEAVE_NOT_FOUND");
    }

    const isAdminOrHR = user.role === "admin" || user.role === "hr";

    if (!isAdminOrHR) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    return leave

}

/**
 * Every leave type, with `eligible` saying whether the caller qualifies today.
 * Admin/HR also get `eligible_count` per type and a summary of missing details
 * (no gender or hire date) that keep people out of limited leave types.
 */
export const getAllLeaveTypes = async (user: { id: string; role: string }) => {
    const isStaff = user.role === "admin" || user.role === "hr";
    const today = leaveToday();

    const [leaveTypes, people] = await Promise.all([
        prisma.leaveType.findMany({ orderBy: { name: "asc" } }),
        prisma.employee.findMany({
            where: isStaff ? activeEmployeeWhere : { id: user.id },
            select: eligibilityPersonSelect,
        }),
    ]);

    const me = people.find((person) => person.id === user.id);

    const data = leaveTypes.map((type) => ({
        ...type,
        eligible: me ? isEligible(me, type, today) : false,
        ...(isStaff && { eligible_count: people.filter((person) => isEligible(person, type, today)).length }),
    }));

    const summary = isStaff
        ? {
              active_employees: people.length,
              missing_gender: people.filter((person) => !person.gender).length,
              missing_hire_date: people.filter((person) => !person.hire_date).length,
          }
        : undefined;

    return { data, summary };
}

export const getMyLeaveBalance = async (userId: string) => {
    const approvedLeaves = await prisma.leaveRequest.findMany({
        where: {
            employee_id: userId,
            status: "approved",
            leaveType: {
                requires_balance: true,
            },
        },
        select: {
            id: true,
        },
    });

    for (const leave of approvedLeaves) {
        await catchUpLeaveDays(leave.id);
    }

    const balances = await prisma.leaveBalance.findMany({
        where: {
            employee_id: userId,
            year: leaveYearOf(leaveToday()),
        },
        include: {
            leaveType: true,
        },
        orderBy: { leaveType: { name: "asc" } },
    });

    const employee = await prisma.employee.findUnique({
        where: {
            id: userId,
        },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            avatar_url: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    const employeeWithAvatar = {
        ...employee,
        avatar_url: await getAvatarUrl(employee.avatar_url),
    };

    const formattedBalances = balances.map((balance) => {
        const allocated = Number(balance.entitled_days);
        const used = Number(balance.used_days);
        const pending = Number(balance.pending_days);

        const remaining = Math.max(
            allocated - used - pending,
            0
        );

        const usagePercentage =
            allocated > 0
                ? Math.round((used / allocated) * 100)
                : 0;

        return {
            id: balance.id,
            year: balance.year,
            leaveType: {
                id: balance.leaveType.id,
                name: balance.leaveType.name,
                is_paid: balance.leaveType.is_paid ?? true,
                requires_document: balance.leaveType.requires_document ?? false,
            },
            allocated,
            used,
            pending,
            remaining,
            usage_percentage: usagePercentage,
        };
    });

    return {
        employee: employeeWithAvatar,
        balances: formattedBalances,
    };
};

export const getTeamLeaveBalances = async (userId: string) => {

    const balances = await prisma.leaveBalance.findMany({

        where: {
            year: leaveYearOf(leaveToday()),
            employee: {
                manager_id: userId,
                ...activeEmployeeWhere,
            },
        },
        include: {
            leaveType: true,
            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    department: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    });

    const employees = new Map<
        string,
        {
            employee: {
                id: string;
                first_name: string;
                last_name: string;
                department: {
                    name: string;
                } | null;
            };
            total_used: number;
            leave_types: {
                id: string;
                name: string;
                used_days: number;
            }[];
            balances: {
                id: string;
                year: number;
                entitled_days: number;
                used_days: number;
                pending_days: number;
                remaining_days: number;
                leaveType: {
                    id: string;
                    name: string;
                };
            }[];
        }
    >();

    for (const balance of balances) {
        const employeeId = balance.employee.id;

        if (!employees.has(employeeId)) {
            employees.set(employeeId, {
                employee: balance.employee,
                total_used: 0,
                leave_types: [],
                balances: [],
            });
        }

        const employee = employees.get(employeeId)!;

        const entitledDays = Number(balance.entitled_days);
        const usedDays = Number(balance.used_days);
        const pendingDays = Number(balance.pending_days);

        employee.total_used += usedDays;

        if (usedDays > 0) {
            employee.leave_types.push({
                id: balance.leaveType.id,
                name: balance.leaveType.name,
                used_days: usedDays,
            });
        }

        employee.balances.push({
            id: balance.id,
            year: balance.year,
            entitled_days: entitledDays,
            used_days: usedDays,
            pending_days: pendingDays,
            remaining_days: Math.max(
                entitledDays - usedDays - pendingDays,
                0
            ),
            leaveType: {
                id: balance.leaveType.id,
                name: balance.leaveType.name,
            },
        });
    }

    return Array.from(employees.values()).map((employee) => ({
        ...employee,
        active_types_used: employee.leave_types.length,
    }));
};

export const getAllLeaveBalances = async ({
    search,
    departmentId,
    leaveTypeId,
    managerId,
    page = 1,
    limit = 7,
}: LeaveBalanceFilters & { managerId?: string }) => {
    page = Math.max(1, Math.floor(Number(page) || 1));
    limit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 7)));

    const skip = (page - 1) * limit;

    const balances = await prisma.leaveBalance.findMany({
        where: {
            year: leaveYearOf(leaveToday()),
            employee: {
                ...activeEmployeeWhere,
                // Managers see only their direct reports.
                ...(managerId && { manager_id: managerId }),

                ...(search && {
                    OR: [
                        {
                            first_name: {
                                contains: search,
                                mode: "insensitive",
                            },
                        },
                        {
                            last_name: {
                                contains: search,
                                mode: "insensitive",
                            },
                        },
                    ],
                }),

                ...(departmentId && {
                    departments: {
                        some: {
                            department_id: departmentId,
                        },
                    },
                }),
            },

            ...(leaveTypeId && {
                leave_type_id: leaveTypeId,
            }),
        },

        include: {
            leaveType: true,
            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    avatar_url: true,
                    departments: {
                        include: {
                            department: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
            },
        },

        orderBy: {
            employee: {
                first_name: "asc",
            },
        },
    });

    const employees = new Map<
        string,
        {
            employee: {
                id: string;
                first_name: string;
                last_name: string;
                avatar_url: string | null;
                departments: {
                    department: {
                        id: string;
                        name: string;
                    };
                }[];
            };
            total_used: number;
            total_entitled: number;
            total_pending: number;
            leave_types_used: string[];
            balances: {
                leave_type_id: string;
                name: string;
                entitled: number;
                used: number;
                pending: number;
                remaining: number;
            }[];
        }
    >();

    for (const balance of balances) {
        const employeeId = balance.employee.id;

        if (!employees.has(employeeId)) {
            employees.set(employeeId, {
                employee: balance.employee,
                total_used: 0,
                total_entitled: 0,
                total_pending: 0,
                leave_types_used: [],
                balances: [],
            });
        }

        const employee = employees.get(employeeId)!;

        const usedDays = Number(balance.used_days ?? 0);
        const entitledDays = Number(balance.entitled_days);
        const pendingDays = Number(balance.pending_days ?? 0);

        employee.total_used += usedDays;
        employee.total_entitled += entitledDays;
        employee.total_pending += pendingDays;
        employee.balances.push({
            leave_type_id: balance.leaveType.id,
            name: balance.leaveType.name,
            entitled: entitledDays,
            used: usedDays,
            pending: pendingDays,
            remaining: Math.max(entitledDays - usedDays - pendingDays, 0),
        });

        if (
            usedDays > 0 &&
            !employee.leave_types_used.includes(balance.leaveType.name)
        ) {
            employee.leave_types_used.push(balance.leaveType.name);
        }
    }

    // Total number of unique employees
    const total = employees.size;
    const totalPages = Math.ceil(total / limit);

    // Paginate grouped employees
    const paginatedEmployees = Array.from(employees.values()).slice(
        skip,
        skip + limit
    );

    const data = await Promise.all(
        paginatedEmployees.map(async (item) => ({
            employee: {
                ...item.employee,
                avatar_url: await getAvatarUrl(item.employee.avatar_url),
            },
            total_used: item.total_used,
            total_entitled: item.total_entitled,
            total_pending: item.total_pending,
            total_remaining: Math.max(item.total_entitled - item.total_used - item.total_pending, 0),
            active_types_used: item.leave_types_used.length,
            leave_types_used: item.leave_types_used,
            balances: item.balances.sort((a, b) => a.name.localeCompare(b.name)),
        }))
    );

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
    };
};

export const getEmployeeLeaveBalance = async (employeeId: string, user: { id: string; role: string }) => {
    await assertCanAccessEmployee(user, employeeId);

    const balances = await prisma.leaveBalance.findMany({
        where: {
            employee_id: employeeId,
            year: leaveYearOf(leaveToday()),
        },
        orderBy: { leaveType: { name: "asc" } },
        include: {
            leaveType: true,
            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                },
            },
        },
    });

    if (balances.length === 0) {
        throw new AppError(
            "Leave balance not found",
            404,
            "LEAVE_BALANCE_NOT_FOUND"
        );
    }

    const employee = balances[0].employee;

    const formattedBalances = balances.map((balance) => {
        const allocated = Number(balance.entitled_days);
        const used = Number(balance.used_days);
        const pending = Number(balance.pending_days);

        const remaining = Math.max(allocated - used - pending, 0);

        const usagePercentage =
            allocated > 0
                ? Math.round((used / allocated) * 100)
                : 0;

        return {
            id: balance.id,
            year: balance.year,

            leaveType: {
                id: balance.leaveType.id,
                name: balance.leaveType.name,
            },

            allocated,
            used,
            pending,
            remaining,
            usage_percentage: usagePercentage,
        };
    });

    return {
        employee,
        balances: formattedBalances,
    };
};

export const getLeaveRequests = async ({
    user,
    status,
    employee_id,
    search,
    leave_type_id,
    page: requestedPage,
    limit: requestedLimit,
}: GetLeaveRequestsInput) => {

    const page = Math.max(1, Math.floor(Number(requestedPage) || 1));
    const limit = Math.min(
        100,
        Math.max(1, Math.floor(Number(requestedLimit) || 7))
    );
    const skip = (page - 1) * limit;

    const isManager = user.role === "manager";
    const isEmployee = user.role === "employee";

    if (isEmployee) {
        employee_id = user.id;
    }

    // Managers may list their own requests or a direct report's.
    if (isManager && employee_id && employee_id !== user.id) {
        const employee = await prisma.employee.findUnique({
            where: { id: employee_id },
            select: {
                manager_id: true,
            },
        });

        if (!employee) {
            throw new AppError(
                "Employee not found",
                404,
                "EMPLOYEE_NOT_FOUND"
            );
        }

        if (employee.manager_id !== user.id) {
            throw new AppError(
                "Forbidden",
                403,
                "FORBIDDEN"
            );
        }
    }

    const effectiveEmployeeId = isEmployee
        ? user.id
        : employee_id;

    const employeeFilter = {
        ...(isManager && !effectiveEmployeeId && {
            manager_id: user.id,
        }),

        ...(search && {
            OR: [
                {
                    first_name: {
                        contains: search,
                        mode: "insensitive" as const,
                    },
                },
                {
                    last_name: {
                        contains: search,
                        mode: "insensitive" as const,
                    },
                },
                {
                    email: {
                        contains: search,
                        mode: "insensitive" as const,
                    },
                },
            ],
        }),
    };

    // Everything except the status filter: used for the per-status counts.
    const scopeWhere: Prisma.LeaveRequestWhereInput = {
        ...(effectiveEmployeeId && {
            employee_id: effectiveEmployeeId,
        }),
        ...(leave_type_id && {
            leave_type_id,
        }),
        ...(Object.keys(employeeFilter).length > 0 && {
            employee: employeeFilter,
        }),
    };

    const whereClause: Prisma.LeaveRequestWhereInput = {
        ...(status && { status }),

        ...(effectiveEmployeeId && {
            employee_id: effectiveEmployeeId,
        }),

        ...(leave_type_id && {
            leave_type_id,
        }),

        ...(Object.keys(employeeFilter).length > 0 && {
            employee: employeeFilter,
        }),
    };

    const [leaveRequests, total, byStatus] = await prisma.$transaction([
        prisma.leaveRequest.findMany({
            where: whereClause,
            skip,
            take: limit,

            select: {
                id: true,
                start_date: true,
                end_date: true,
                total_days: true,
                reason: true,
                status: true,
                approved_at: true,
                created_at: true,
                rejection_reason: true,

                employee: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        avatar_url: true,
                        job_title: true,
                    },
                },

                leaveType: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },

            orderBy: {
                created_at: "desc",
            },
        }),

        prisma.leaveRequest.count({
            where: whereClause,
        }),

        prisma.leaveRequest.groupBy({
            by: ["status"],
            where: scopeWhere,
            orderBy: { status: "asc" },
            _count: { _all: true },
        }),
    ]);

    const statusCount = (value: string) => {
        const row = byStatus.find((item) => item.status === value);
        return row && typeof row._count === "object" ? row._count._all ?? 0 : 0;
    };
    const counts = {
        all: byStatus.reduce((sum, row) => sum + (typeof row._count === "object" ? row._count._all ?? 0 : 0), 0),
        pending: statusCount("pending"),
        approved: statusCount("approved"),
        rejected: statusCount("rejected"),
        cancelled: statusCount("cancelled"),
    };

    const data = await Promise.all(
        leaveRequests.map(async (request) => ({
            id: request.id,
            start_date: request.start_date,
            end_date: request.end_date,
            total_days: Number(request.total_days),
            reason: request.reason,
            status: request.status,
            approved_at: request.approved_at,
            created_at: request.created_at,
            rejection_reason: request.rejection_reason,

            employee: {
                id: request.employee.id,
                first_name: request.employee.first_name,
                last_name: request.employee.last_name,
                email: request.employee.email,
                job_title: request.employee.job_title,
                avatar_url: await getAvatarUrl(request.employee.avatar_url),
            },

            leaveType: {
                id: request.leaveType.id,
                name: request.leaveType.name,
            },
        }))
    );

    const totalPages = Math.ceil(total / limit);

    return {
        data,
        counts,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
    };
};

export const getLeaveRequestById = async (
    id: string,
    user: { id: string; role: string }
) => {
    const leaveRequest = await prisma.leaveRequest.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            employee_id: true,
            leave_type_id: true,
            start_date: true,
            end_date: true,
            total_days: true,
            reason: true,
            status: true,
            approved_by: true,
            approved_at: true,
            rejection_reason: true,
            created_at: true,
            updated_at: true,

            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    email: true,
                    avatar_url: true,
                    departments: {
                        select: {
                            department: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
            },

            leaveType: {
                select: {
                    id: true,
                    name: true,
                    default_days_per_year: true,
                    requires_document: true,
                    is_paid: true,
                    carries_over: true,
                    max_carryover_days: true,
                    created_at: true,
                },
            },

            approver: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    email: true,
                },
            },
        },
    });

    if (!leaveRequest) {
        throw new AppError(
            "Leave request not found",
            404,
            "LEAVE_REQUEST_NOT_FOUND"
        );
    }

    await assertCanAccessEmployee(user, leaveRequest.employee_id);

    // Generate presigned avatar URL
    const avatarUrl = await getAvatarUrl(leaveRequest.employee.avatar_url);

    return {
        ...leaveRequest,
        employee: {
            ...leaveRequest.employee,
            avatar_url: avatarUrl,
            departments: leaveRequest.employee.departments.map(
                (assignment) => ({
                    id: assignment.department.id,
                    name: assignment.department.name,
                })
            ),
        },
    };
};
export const seedLeaveBalance = async (tx: Prisma.TransactionClient, employeeId: string) => {

    // This year's balances for the leave types the new employee qualifies for.
    await syncLeaveBalances(tx, { employeeIds: [employeeId] });
};


/* ---------- Leave notifications (sent after the change has committed) ---------- */

const formatLeaveDate = (date: Date) =>
    date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const formatLeaveRange = (start: Date, end: Date) => {
    const from = formatLeaveDate(start);
    const to = formatLeaveDate(end);
    return from === to ? from : `${from} – ${to}`;
};

const dayCount = (days: unknown) => {
    const n = Number(days);
    return `${n} ${n === 1 ? "day" : "days"}`;
};

/** Who reviews this employee's leave: their manager, or admin/HR when they have none. */
const getLeaveReviewerIds = async (employeeId: string, managerId: string | null) =>
    managerId ? [managerId] : getHrRecipientIds(employeeId);

/** Where an employee manages their own leave (/my-leave is the employee-role page). */
const ownLeaveLink = (role: string) => (role === "employee" ? "/my-leave" : "/leave?tab=my-leave");

const notifyLeaveSubmitted = async (request: { id: string; employee_id: string; start_date: Date; end_date: Date; total_days: unknown; leaveType: { name: string } }) => {
    const employee = await prisma.employee.findUnique({
        where: { id: request.employee_id },
        select: { first_name: true, last_name: true, manager_id: true },
    });
    if (!employee) return;

    const reviewers = await getLeaveReviewerIds(request.employee_id, employee.manager_id);

    await createNotifications(reviewers, {
        type: "LEAVE",
        title: "New leave request",
        message: `${employee.first_name} ${employee.last_name} requested ${dayCount(request.total_days)} of ${request.leaveType.name} (${formatLeaveRange(request.start_date, request.end_date)}).`,
        link: "/leave?tab=requests",
    });
};

export const submitLeaveRequests = async (
    employeeId: string,
    data: SubmitLeaveRequestType
) => {
    const startDate = data.start_date;
    const endDate = data.end_date;

    if (endDate < startDate) {
        throw new AppError("The end date can't be before the start date.", 400, "INVALID_DATE_RANGE");
    }

    const year = leaveYearOf(startDate);
    if (leaveYearOf(endDate) !== year) {
        throw new AppError(
            "Leave can't run across two calendar years. Split it into one request per year.",
            400,
            "SPANS_TWO_YEARS"
        );
    }

    const totalDays = countWorkingDays(startDate, endDate);
    if (totalDays === 0) {
        throw new AppError("Those dates fall on a weekend. Choose at least one working day.", 400, "NO_WORKING_DAYS");
    }

    const created = await prisma.$transaction(async (tx) => {
        const leaveType = await tx.leaveType.findUnique({
            where: { id: data.leave_type_id },
            select: {
                id: true,
                name: true,
                requires_document: true,
                requires_balance: true,
                eligible_genders: true,
                eligible_employment_types: true,
                min_service_months: true,
            },
        });

        if (!leaveType) {
            throw new AppError("Leave type not found", 404, "LEAVE_TYPE_NOT_FOUND");
        }

        const person = await tx.employee.findUnique({
            where: { id: employeeId },
            select: eligibilityPersonSelect,
        });
        if (!person) {
            throw new AppError("Employee not found", 404, "EMPLOYEE_NOT_FOUND");
        }

        // Judged on the first day of the leave, so someone can book leave they will
        // qualify for by then.
        const problem = eligibilityProblem(person, leaveType, startDate);
        if (problem) {
            throw new AppError(problem, 403, "NOT_ELIGIBLE");
        }

        // Attachments aren't supported on leave requests yet, so a type that demands
        // one can't be booked online.
        if (leaveType.requires_document) {
            throw new AppError(
                `${leaveType.name} needs a supporting document. Please contact HR to book it.`,
                400,
                "DOCUMENT_REQUIRED"
            );
        }

        const overlap = await tx.leaveRequest.findFirst({
            where: {
                employee_id: employeeId,
                status: { in: ["pending", "approved"] },
                start_date: { lte: endDate },
                end_date: { gte: startDate },
            },
            select: { id: true },
        });

        if (overlap) {
            throw new AppError(
                "You already have a pending or approved request for some of these days.",
                400,
                "DATE_OVERLAP"
            );
        }

        if (leaveType.requires_balance) {
            const balance = await ensureLeaveBalance(tx, employeeId, leaveType.id, year);
            if (!balance) {
                throw new AppError("Leave balance record not found", 404, "NO_BALANCE_RECORD");
            }

            const remaining =
                Number(balance.entitled_days) - Number(balance.used_days ?? 0) - Number(balance.pending_days ?? 0);

            if (remaining < totalDays) {
                throw new AppError(
                    `Not enough ${leaveType.name} left: you asked for ${dayCount(totalDays)} and have ${dayCount(Math.max(remaining, 0))} available in ${year}.`,
                    400,
                    "INSUFFICIENT_BALANCE"
                );
            }

            // Reserve the days now; they move to "used" as each day passes.
            await tx.leaveBalance.update({
                where: { id: balance.id },
                data: { pending_days: { increment: totalDays } },
            });
        }

        return tx.leaveRequest.create({
            data: {
                employee_id: employeeId,
                leave_type_id: leaveType.id,
                start_date: startDate,
                end_date: endDate,
                total_days: totalDays,
                reason: data.reason,
                status: "pending",
            },
            include: {
                employee: { select: { id: true, first_name: true, last_name: true, email: true, avatar_url: true } },
                leaveType: { select: { id: true, name: true } },
            },
        });
    });

    await notifySafely(() => notifyLeaveSubmitted(created));

    return created;
};

/** Gives reserved days back to the balance (reject, or cancel before any day was used). */
const releaseReservedDays = async (
    tx: Prisma.TransactionClient,
    request: { employee_id: string; leave_type_id: string; start_date: Date; total_days: Prisma.Decimal },
    requiresBalance: boolean
) => {
    if (!requiresBalance) return;
    await tx.leaveBalance.updateMany({
        where: {
            employee_id: request.employee_id,
            leave_type_id: request.leave_type_id,
            year: leaveYearOf(request.start_date),
        },
        data: { pending_days: { decrement: request.total_days } },
    });
};

export const approveOrRejectRequest = async (
    action: "APPROVE" | "REJECT",
    requestId: string,
    role: string,
    managerId: string,
    rejectionReason?: string
) => {
    const leaveRequest = await prisma.leaveRequest.findUnique({
        where: { id: requestId },
        include: { employee: true, leaveType: true },
    });

    if (!leaveRequest) {
        throw new AppError("Leave request not found", 404, "LEAVE_REQUEST_NOT_FOUND");
    }

    if (role !== "admin" && role !== "hr" && role !== "manager") {
        throw new AppError("You are not allowed to review leave requests", 403, "FORBIDDEN");
    }

    // Only admins may review their own leave request; HR and managers need someone else.
    const isSelfReview = leaveRequest.employee_id === managerId;
    if (isSelfReview && role !== "admin") {
        throw new AppError("You cannot review your own leave request", 403, "FORBIDDEN");
    }

    // Managers can only approve/reject requests from their direct reports.
    if (role === "manager" && leaveRequest.employee.manager_id !== managerId) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    if (action === "REJECT" && !rejectionReason?.trim()) {
        throw new AppError("Rejection reason is required", 400, "VALIDATION_ERROR");
    }

    const updated = await prisma.$transaction(async (tx) => {
        // Claim the request atomically, so two reviewers acting at once can't both
        // process it (which would release the reserved days twice).
        const claimed = await tx.leaveRequest.updateMany({
            where: { id: requestId, status: "pending" },
            data:
                action === "APPROVE"
                    ? { status: "approved", approved_by: managerId, approved_at: new Date(), updated_at: new Date() }
                    : {
                        status: "rejected",
                        approved_by: managerId,
                        approved_at: new Date(),
                        rejection_reason: rejectionReason!.trim(),
                        updated_at: new Date(),
                    },
        });

        if (claimed.count === 0) {
            throw new AppError("This request has already been reviewed or cancelled.", 409, "ALREADY_PROCESSED");
        }

        if (action === "REJECT") {
            await releaseReservedDays(tx, leaveRequest, leaveRequest.leaveType.requires_balance);
        }

        return tx.leaveRequest.findUniqueOrThrow({ where: { id: requestId } });
    });

    // Leave approved after it already started: record the days that have passed.
    if (action === "APPROVE") {
        await catchUpLeaveDays(requestId).catch((error) => console.error("Leave catch-up failed:", error));
    }

    // A self-review leaves no second pair of eyes, so let the other admins and HR know.
    if (isSelfReview) {
        await notifySafely(async () => {
            const others = await getHrRecipientIds(leaveRequest.employee_id);
            const name = `${leaveRequest.employee.first_name} ${leaveRequest.employee.last_name}`;
            const range = formatLeaveRange(leaveRequest.start_date, leaveRequest.end_date);
            return createNotifications(others, {
                type: "LEAVE",
                title: action === "APPROVE" ? "Leave self-approved" : "Leave self-declined",
                message: action === "APPROVE"
                    ? `${name} approved their own ${leaveRequest.leaveType.name} for ${range} (${dayCount(leaveRequest.total_days)}).`
                    : `${name} declined their own ${leaveRequest.leaveType.name} request for ${range}.`,
                link: "/leave?tab=requests",
            });
        });
        return updated;
    }

    // Tell the employee the outcome.
    await notifySafely(() => {
        const range = formatLeaveRange(leaveRequest.start_date, leaveRequest.end_date);
        const approved = action === "APPROVE";

        return createNotification({
            userId: leaveRequest.employee_id,
            type: "LEAVE",
            title: approved ? "Leave approved" : "Leave request declined",
            message: approved
                ? `Your ${leaveRequest.leaveType.name} request for ${range} (${dayCount(leaveRequest.total_days)}) was approved.`
                : `Your ${leaveRequest.leaveType.name} request for ${range} was declined. Reason: ${rejectionReason!.trim()}`,
            link: ownLeaveLink(leaveRequest.employee.role),
        });
    });

    return updated;
};

/**
 * The employee withdraws their own request: a pending one, or an approved one that
 * hasn't started yet. The reserved days go back to their balance.
 */
export const cancelRequest = async (requestId: string, employeeId: string) => {
    const request = await prisma.leaveRequest.findUnique({
        where: { id: requestId },
        include: { employee: true, leaveType: { select: { name: true, requires_balance: true } } },
    });

    if (!request) {
        throw new AppError("Leave request not found", 404, "LEAVE_REQUEST_NOT_FOUND");
    }

    if (request.employee_id !== employeeId) {
        throw new AppError("You can only cancel your own leave requests.", 403, "FORBIDDEN");
    }

    const today = leaveToday();
    const cancellable =
        request.status === "pending" || (request.status === "approved" && request.start_date > today);

    if (!cancellable) {
        throw new AppError(
            request.status === "approved"
                ? "This leave has already started, so it can't be cancelled. Ask HR to adjust it."
                : "Only pending requests, or approved leave that hasn't started, can be cancelled.",
            400,
            "CANNOT_CANCEL_REQUEST"
        );
    }

    const wasApproved = request.status === "approved";

    const cancelled = await prisma.$transaction(async (tx) => {
        const claimed = await tx.leaveRequest.updateMany({
            where: { id: requestId, status: request.status },
            data: { status: "cancelled", updated_at: new Date() },
        });
        if (claimed.count === 0) {
            throw new AppError("This request changed while you were cancelling it. Refresh and try again.", 409, "ALREADY_PROCESSED");
        }

        await releaseReservedDays(tx, request, request.leaveType.requires_balance);

        return tx.leaveRequest.findUniqueOrThrow({ where: { id: requestId } });
    });

    // Let the reviewer know the request no longer needs action (or the approved leave is off).
    await notifySafely(async () => {
        const reviewers = await getLeaveReviewerIds(request.employee_id, request.employee.manager_id);
        await createNotifications(reviewers.filter((id) => id !== employeeId), {
            type: "LEAVE",
            title: wasApproved ? "Approved leave cancelled" : "Leave request cancelled",
            message: `${request.employee.first_name} ${request.employee.last_name} cancelled their ${wasApproved ? "approved " : ""}${request.leaveType.name} for ${formatLeaveRange(request.start_date, request.end_date)}.`,
            link: "/leave?tab=requests",
        });
    });

    return cancelled;
};

/* ---------- Overview ---------- */

const UPCOMING_DAYS = 30;

/** Which requests a user may see in overviews: admin/HR all, managers their direct reports, others their own. */
const visibleRequestsWhere = (user: { id: string; role: string }): Prisma.LeaveRequestWhereInput => {
    if (user.role === "admin" || user.role === "hr") return {};
    if (user.role === "manager") return { employee: { manager_id: user.id } };
    return { employee_id: user.id };
};

export const getLeaveStatsFor = async (user: { id: string; role: string }) => {
    const scope = visibleRequestsWhere(user);
    const today = leaveToday();
    const year = today.getUTCFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));

    const [byStatus, currentlyOnLeave, upcoming, daysTakenThisYear] = await Promise.all([
        prisma.leaveRequest.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
        prisma.leaveRequest.count({
            where: { ...scope, status: "approved", start_date: { lte: today }, end_date: { gte: today } },
        }),
        prisma.leaveRequest.count({
            where: { ...scope, status: "approved", start_date: { gt: today, lte: addDays(today, UPCOMING_DAYS) } },
        }),
        prisma.leaveRequest.aggregate({
            where: { ...scope, status: "approved", start_date: { gte: yearStart, lte: today } },
            _sum: { total_days: true },
        }),
    ]);

    const count = (status: string) => byStatus.find((row) => row.status === status)?._count._all ?? 0;
    const totalRequests = byStatus.reduce((sum, row) => sum + row._count._all, 0);

    return {
        totalRequests,
        pendingRequests: count("pending"),
        approvedLeaves: count("approved"),
        // Kept for older clients (the manager stats used this name).
        approvedRequests: count("approved"),
        rejectedLeaves: count("rejected"),
        cancelledRequests: count("cancelled"),
        currentlyOnLeave,
        upcomingLeaves: upcoming,
        daysTakenThisYear: Number(daysTakenThisYear._sum.total_days ?? 0),
    };
};

export const getAdminLeaveStats = () => getLeaveStatsFor({ id: "", role: "admin" });
export const getManagerLeaveStats = (managerId: string) => getLeaveStatsFor({ id: managerId, role: "manager" });
export const getEmployeeLeaveStats = (employeeId: string) => getLeaveStatsFor({ id: employeeId, role: "employee" });

/**
 * Approved leave that is happening today, plus (with `days`) leave starting within
 * that many days. Each item says whether it is happening now.
 */
export const getCurrentlyOnLeave = async (user: User, days = 0) => {
    const today = leaveToday();
    const horizon = addDays(today, Math.min(Math.max(days, 0), 90));

    const leaves = await prisma.leaveRequest.findMany({
        where: {
            ...visibleRequestsWhere(user),
            status: "approved",
            start_date: { lte: horizon },
            end_date: { gte: today },
        },
        select: {
            id: true,
            start_date: true,
            end_date: true,
            total_days: true,
            status: true,
            employee: { select: { id: true, first_name: true, last_name: true, avatar_url: true, job_title: true } },
            leaveType: { select: { id: true, name: true } },
        },
        orderBy: [{ start_date: "asc" }, { end_date: "asc" }],
        take: 50,
    });

    return Promise.all(
        leaves.map(async (leave) => ({
            ...leave,
            total_days: Number(leave.total_days),
            is_current: leave.start_date <= today,
            employee: { ...leave.employee, avatar_url: await getAvatarUrl(leave.employee.avatar_url) },
        }))
    );
};

export const getRecentLeaveRequest = async (user: User) => {
    const recentRequests = await prisma.leaveRequest.findMany({
        where: visibleRequestsWhere(user),
        select: {
            id: true,
            start_date: true,
            end_date: true,
            total_days: true,
            status: true,
            created_at: true,
            employee: { select: { id: true, first_name: true, last_name: true, avatar_url: true } },
            leaveType: { select: { id: true, name: true } },
        },
        orderBy: { created_at: "desc" },
        take: 6,
    });

    return Promise.all(
        recentRequests.map(async (request) => ({
            ...request,
            total_days: Number(request.total_days),
            employee: { ...request.employee, avatar_url: await getAvatarUrl(request.employee.avatar_url) },
        }))
    );
};
