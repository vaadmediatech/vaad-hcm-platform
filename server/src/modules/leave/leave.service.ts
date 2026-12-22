import { Prisma } from "@prisma/client";
import prisma from "../../config/prisma.ts";
import { AppError } from "../../errors/appError.ts";
import { calculateWorkingDays } from "../../utils/date.utils.ts";
import { User } from "../employees/employee.service.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { assertCanAccessEmployee } from "../../utils/access.ts";
import { createNotification, createNotifications, getHrRecipientIds, notifySafely } from "../notifications/notification.service.ts";
import { DateTime } from "luxon";
import { CreateLeaveTypes, DeleteLeaveType, GetLeaveRequestsInput, LeaveBalanceFilters, SubmitLeaveRequestType, UpdateLeaveTypes } from "./leave.types.ts";

export const createLeaveTypes = async ({
    name,
    is_paid,
    carries_over,
    requires_document,
    max_carryover_days,
    default_days_per_year,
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
                is_paid: is_paid ?? false,
                requires_document: requires_document ?? false,
                carries_over: carries_over ?? false,
                max_carryover_days: maxCarryover,
            },
        });

        // Get ALL employees regardless of status
        const employees = await tx.employee.findMany({
            select: {
                id: true,
            },
        });

        if (employees.length > 0) {
            await tx.leaveBalance.createMany({
                data: employees.map((employee) => ({
                    employee_id: employee.id,
                    leave_type_id: leaveType.id,
                    entitled_days: default_days_per_year ?? 0,
                    used_days: 0,
                })),
            });
        }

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
            },
        });

        // 7. Synchronize employee entitlements when annual days change
        if (default_days_per_year !== undefined) {
            const newEntitlement = default_days_per_year ?? 0;

            // Update existing employee balances.
            // used_days is deliberately preserved.
            await tx.leaveBalance.updateMany({
                where: {
                    leave_type_id: id,
                },
                data: {
                    entitled_days: newEntitlement,
                },
            });

            // Get all employees, including inactive employees.
            const employees = await tx.employee.findMany({
                select: {
                    id: true,
                },
            });

            // Find employees who already have a balance.
            const existingBalances = await tx.leaveBalance.findMany({
                where: {
                    leave_type_id: id,
                },
                select: {
                    employee_id: true,
                },
            });

            const existingEmployeeIds = new Set(
                existingBalances.map((balance) => balance.employee_id)
            );

            // Create balances for employees without one.
            const missingBalances = employees
                .filter(
                    (employee) => !existingEmployeeIds.has(employee.id)
                )
                .map((employee) => ({
                    employee_id: employee.id,
                    leave_type_id: id,
                    entitled_days: newEntitlement,
                    used_days: 0,
                }));

            if (missingBalances.length > 0) {
                await tx.leaveBalance.createMany({
                    data: missingBalances,
                    skipDuplicates: true,
                });
            }
        }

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

export const getAllLeaveTypes = async () => {
    const leaveTypes = await prisma.leaveType.findMany({
        orderBy: {
            name: "asc",
        }
    })

    return leaveTypes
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
        },
        include: {
            leaveType: true,
        },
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
            employee: {
                manager_id: userId,
                status: "active",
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

    if (balances.length === 0) {
        throw new AppError(
            "Leave balance not found",
            404,
            "LEAVE_BALANCE_NOT_FOUND"
        );
    }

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
    page = 1,
    limit = 7,
}: LeaveBalanceFilters) => {
    page = Math.max(1, Math.floor(Number(page) || 1));
    limit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 7)));

    const skip = (page - 1) * limit;

    const balances = await prisma.leaveBalance.findMany({
        where: {
            employee: {
                status: "active",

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
            leave_types_used: string[];
        }
    >();

    for (const balance of balances) {
        const employeeId = balance.employee.id;

        if (!employees.has(employeeId)) {
            employees.set(employeeId, {
                employee: balance.employee,
                total_used: 0,
                leave_types_used: [],
            });
        }

        const employee = employees.get(employeeId)!;

        const usedDays = Number(balance.used_days);

        employee.total_used += usedDays;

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
            active_types_used: item.leave_types_used.length,
            leave_types_used: item.leave_types_used,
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

export const getEmployeeLeaveBalance = async (employeeId: string) => {
    const balances = await prisma.leaveBalance.findMany({
        where: {
            employee_id: employeeId,
        },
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

    if (isManager && employee_id) {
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

    const [leaveRequests, total] = await prisma.$transaction([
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

                employee: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        avatar_url: true,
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
    ]);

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

            employee: {
                id: request.employee.id,
                first_name: request.employee.first_name,
                last_name: request.employee.last_name,
                email: request.employee.email,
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

    const currentYear = new Date().getFullYear();

    const leaveTypes = await tx.leaveType.findMany({
        select: {
            id: true,
            default_days_per_year: true,
        },
    });

    for (const leaveType of leaveTypes) {
        await tx.leaveBalance.upsert({
            where: {
                employee_id_leave_type_id_year: {
                    employee_id: employeeId,
                    leave_type_id: leaveType.id,
                    year: currentYear
                },
            },
            update: {},
            create: {
                employee_id: employeeId,
                leave_type_id: leaveType.id,
                year: currentYear,
                entitled_days: leaveType.default_days_per_year ?? 0,
            },
        });
    }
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
const ownLeaveLink = (role: string) => (role === "employee" ? "/my-leave" : "/leave");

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
        link: "/leave",
    });
};

export const submitLeaveRequests = async (
    employeeId: string,
    data: SubmitLeaveRequestType
) => {
    const created = await prisma.$transaction(async (tx) => {

        const totalDays = calculateWorkingDays({
            startDate: data.start_date,
            endDate: data.end_date,
        });

        const currentYear = new Date().getFullYear();

        const leaveType = await tx.leaveType.findUnique({
            where: {
                id: data.leave_type_id,
            },
            select: {
                id: true,
                name: true,
                requires_document: true,
                requires_balance: true,
            },
        });

        if (!leaveType) {
            throw new AppError(
                "Leave type not found",
                404,
                "LEAVE_TYPE_NOT_FOUND"
            );
        }

        // Check if supporting document is required
        if (leaveType.requires_document && !data.document_url) {
            throw new AppError(
                `${leaveType.name} requires a supporting document`,
                400,
                "DOCUMENT_REQUIRED"
            );
        }

        // Only leave types that require a balance
        // should check and reserve leave days.
        if (leaveType.requires_balance) {
            const balance = await tx.leaveBalance.findUnique({
                where: {
                    employee_id_leave_type_id_year: {
                        employee_id: employeeId,
                        leave_type_id: data.leave_type_id,
                        year: currentYear,
                    },
                },
            });

            if (!balance) {
                throw new AppError(
                    "Leave balance record not found",
                    404,
                    "NO_BALANCE_RECORD"
                );
            }

            const remaining =
                Number(balance.entitled_days) -
                Number(balance.used_days ?? 0) -
                Number(balance.pending_days ?? 0);

            if (remaining < totalDays) {
                throw new AppError(
                    "Insufficient leave balance",
                    400,
                    "INSUFFICIENT_BALANCE"
                );
            }
        }

        // Check for overlapping pending/approved leave
        const overlap = await tx.leaveRequest.findFirst({
            where: {
                employee_id: employeeId,
                status: {
                    in: ["pending", "approved"],
                },
                start_date: {
                    lte: data.end_date,
                },
                end_date: {
                    gte: data.start_date,
                },
            },
        });

        if (overlap) {
            throw new AppError(
                "Leave request overlaps with an existing request",
                400,
                "DATE_OVERLAP"
            );
        }

        const request = await tx.leaveRequest.create({
            data: {
                employee_id: employeeId,
                leave_type_id: data.leave_type_id,
                start_date: data.start_date,
                end_date: data.end_date,
                total_days: totalDays,
                reason: data.reason,
                document_url: data.document_url,
                status: "pending",
            },
            include: {
                employee: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        email: true,
                        avatar_url: true,
                    },
                },
                leaveType: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        // Only reserve pending days for leave types
        // that actually consume a leave balance.
        if (leaveType.requires_balance) {
            await tx.leaveBalance.update({
                where: {
                    employee_id_leave_type_id_year: {
                        employee_id: employeeId,
                        leave_type_id: data.leave_type_id,
                        year: currentYear,
                    },
                },
                data: {
                    pending_days: {
                        increment: totalDays,
                    },
                },
            });
        }

        return request;
    });

    await notifySafely(() => notifyLeaveSubmitted(created));

    return created;
};

export const consumeLeaveDay = async (leaveRequestId: string) => {
    return await prisma.$transaction(async (tx) => {
        const leaveRequest = await tx.leaveRequest.findUnique({
            where: {
                id: leaveRequestId,
            },
            include: {
                leaveType: true,
            },
        });

        if (!leaveRequest) {
            throw new AppError(
                "Leave request not found",
                404,
                "LEAVE_REQUEST_NOT_FOUND"
            );
        }

        // Only approved leave can consume days
        if (leaveRequest.status !== "approved") {
            return null;
        }

        // Unpaid/non-balance leave does not consume a balance
        if (!leaveRequest.leaveType.requires_balance) {
            return null;
        }

        const today = DateTime.now().setZone("Africa/Lagos").startOf("day");

        const startDate = DateTime.fromJSDate(leaveRequest.start_date)
            .setZone("Africa/Lagos")
            .startOf("day");

        const endDate = DateTime.fromJSDate(leaveRequest.end_date)
            .setZone("Africa/Lagos")
            .startOf("day");


        // Leave has not started yet
        if (today < startDate) {
            return null;
        }

        // Leave has already ended
        if (today > endDate) {
            return null;
        }

        // Saturday = 6, Sunday = 0
        const dayOfWeek = today.weekday;

        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return null;
        }

        // Prevent consuming the same leave day twice
        const existingLeaveDay = await tx.leaveDay.findUnique({
            where: {
                leave_request_id_date: {
                    leave_request_id: leaveRequestId,
                    date: today.toJSDate(),
                },
            },
        });

        if (existingLeaveDay?.consumed) {
            return null;
        }

        // Make sure the LeaveDay record exists
        const leaveDay = existingLeaveDay
            ? existingLeaveDay
            : await tx.leaveDay.create({
                data: {
                    leave_request_id: leaveRequestId,
                    date: today.toJSDate(),
                },
            });

        // Make sure there is still a reserved day available
        const balance = await tx.leaveBalance.findUnique({
            where: {
                employee_id_leave_type_id_year: {
                    employee_id: leaveRequest.employee_id,
                    leave_type_id: leaveRequest.leave_type_id,
                    year: startDate.year,
                },
            },
        });

        if (!balance) {
            throw new AppError(
                "Leave balance record not found",
                404,
                "NO_BALANCE_RECORD"
            );
        }

        if (Number(balance.pending_days) <= 0) {
            return null;
        }

        // Consume exactly ONE day
        await tx.leaveBalance.update({
            where: {
                employee_id_leave_type_id_year: {
                    employee_id: leaveRequest.employee_id,
                    leave_type_id: leaveRequest.leave_type_id,
                    year: startDate.year,
                },
            },
            data: {
                pending_days: {
                    decrement: 1,
                },
                used_days: {
                    increment: 1,
                },
            },
        });

        // Mark this particular date as consumed
        await tx.leaveDay.update({
            where: {
                id: leaveDay.id,
            },
            data: {
                consumed: true,
                consumed_at: new Date(),
            },
        });

        return leaveDay;
    });
};

export const processActiveLeaves = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeLeaves = await prisma.leaveRequest.findMany({
        where: {
            status: "approved",

            start_date: {
                lte: today,
            },

            end_date: {
                gte: today,
            },

            leaveType: {
                requires_balance: true,
            },
        },

        select: {
            id: true,
            employee_id: true,
            leave_type_id: true,
            start_date: true,
            end_date: true,
        },
    });

    const results = [];

    for (const leave of activeLeaves) {
        const result = await consumeLeaveDay(leave.id);

        results.push({
            leaveRequestId: leave.id,
            consumed: Boolean(result),
        });
    }

    return results;
};


export const catchUpLeaveDays = async (leaveRequestId: string) => {
    return await prisma.$transaction(async (tx) => {
        const leaveRequest = await tx.leaveRequest.findUnique({
            where: {
                id: leaveRequestId,
            },
            include: {
                leaveType: true,
            },
        });

        if (!leaveRequest) {
            throw new AppError(
                "Leave request not found",
                404,
                "LEAVE_REQUEST_NOT_FOUND"
            );
        }

        // Only approved leave can consume days
        if (leaveRequest.status !== "approved") {
            return [];
        }

        // Leave types that don't require a balance should not consume days
        if (!leaveRequest.leaveType.requires_balance) {
            return [];
        }

        const startDate = DateTime.fromJSDate(leaveRequest.start_date)
            .setZone("Africa/Lagos")
            .startOf("day");

        const endDate = DateTime.fromJSDate(leaveRequest.end_date)
            .setZone("Africa/Lagos")
            .startOf("day");

        const today = DateTime.now()
            .setZone("Africa/Lagos")
            .startOf("day");

        // Never process beyond the leave end date
        const processUntil = today < endDate ? today : endDate;

        // Leave hasn't started yet
        if (processUntil < startDate) {
            return [];
        }

        const balance = await tx.leaveBalance.findUnique({
            where: {
                employee_id_leave_type_id_year: {
                    employee_id: leaveRequest.employee_id,
                    leave_type_id: leaveRequest.leave_type_id,
                    year: startDate.year,
                },
            },
        });

        if (!balance) {
            throw new AppError(
                "Leave balance record not found",
                404,
                "NO_BALANCE_RECORD"
            );
        }

        // Use a normal number only for loop calculations.
        // Prisma still keeps pending_days/used_days as Decimal.
        let remainingPendingDays = Number(balance.pending_days);

        const processedDays: string[] = [];

        let currentDate = startDate;

        while (currentDate <= processUntil) {
            // Skip Saturday and Sunday
            if (currentDate.weekday !== 6 && currentDate.weekday !== 7) {

                const date = currentDate.toISODate();

                if (date) {
                    const existingLeaveDay = await tx.leaveDay.findUnique({
                        where: {
                            leave_request_id_date: {
                                leave_request_id: leaveRequestId,
                                date: new Date(`${date}T00:00:00.000Z`),
                            },
                        },
                    });

                    // Only consume days that haven't already been consumed
                    if (!existingLeaveDay?.consumed) {
                        // Nothing left to consume
                        if (remainingPendingDays <= 0) {
                            break;
                        }

                        const leaveDay = existingLeaveDay ? existingLeaveDay
                            : await tx.leaveDay.create({
                                data: {
                                    leave_request_id: leaveRequestId,
                                    date: new Date(`${date}T00:00:00.000Z`),
                                },
                            });

                        await tx.leaveBalance.update({
                            where: {
                                employee_id_leave_type_id_year: {
                                    employee_id: leaveRequest.employee_id,
                                    leave_type_id:
                                        leaveRequest.leave_type_id,
                                    year: startDate.year,
                                },
                            },
                            data: {
                                pending_days: {
                                    decrement: 1,
                                },
                                used_days: {
                                    increment: 1,
                                },
                            },
                        });

                        await tx.leaveDay.update({
                            where: {
                                id: leaveDay.id,
                            },
                            data: {
                                consumed: true,
                                consumed_at: new Date(),
                            },
                        });

                        // Update local counter for the next iteration
                        remainingPendingDays -= 1;
                        processedDays.push(date);
                    }
                }
            }
            currentDate = currentDate.plus({ days: 1 });
        }
        return processedDays;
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
        include: {
            employee: true,
            leaveType: true,
        },
    });

    if (!leaveRequest) {
        throw new AppError(
            "Leave request not found",
            404,
            "LEAVE_REQUEST_NOT_FOUND"
        );
    }

    if (leaveRequest.status !== "pending") {
        throw new AppError(
            "Request has already been processed",
            400,
            "ALREADY_PROCESSED"
        );
    }

    if (role !== "admin" && role !== "hr" && role !== "manager") {
        throw new AppError(
            "You are not allowed to review leave requests",
            403,
            "FORBIDDEN"
        );
    }

    // Only admins may review their own leave request; HR and managers need someone else.
    const isSelfReview = leaveRequest.employee_id === managerId;
    if (isSelfReview && role !== "admin") {
        throw new AppError(
            "You cannot review your own leave request",
            403,
            "FORBIDDEN"
        );
    }

    // Managers can only approve/reject requests from their employees
    if (role === "manager") {
        if (leaveRequest.employee.manager_id !== managerId) {
            throw new AppError(
                "Forbidden",
                403,
                "FORBIDDEN"
            );
        }
    }

    const year = leaveRequest.start_date.getFullYear();

    const updated = await prisma.$transaction(async (tx) => {
        if (action === "APPROVE") {
            return await tx.leaveRequest.update({
                where: {
                    id: requestId,
                },
                data: {
                    status: "approved",
                    approved_by: managerId,
                    approved_at: new Date(),
                },
            });
        }
        if (action === "REJECT") {

            if (!rejectionReason) {
                throw new AppError(
                    "Rejection reason is required",
                    400,
                    "VALIDATION_ERROR"
                );
            }

            // pending_days is only incremented on submit for leave types
            // that require a balance, so only release it for those.
            if (leaveRequest.leaveType.requires_balance) {
                await tx.leaveBalance.update({
                    where: {
                        employee_id_leave_type_id_year: {
                            employee_id: leaveRequest.employee_id,
                            leave_type_id: leaveRequest.leave_type_id,
                            year,
                        },
                    },
                    data: {
                        pending_days: {
                            decrement: leaveRequest.total_days,
                        },
                    },
                });
            }

            return await tx.leaveRequest.update({
                where: {
                    id: requestId,
                },
                data: {
                    status: "rejected",
                    approved_by: managerId,
                    approved_at: new Date(),
                    rejection_reason: rejectionReason,
                },
            });
        }
    });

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
                link: "/leave",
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
                : `Your ${leaveRequest.leaveType.name} request for ${range} was declined. Reason: ${rejectionReason}`,
            link: ownLeaveLink(leaveRequest.employee.role),
        });
    });

    return updated;
};
export const cancelRequest = async (requestId: string, employeeId: string) => {

    const request = await prisma.leaveRequest.findUnique({
        where: { id: requestId },
        include: { employee: true, leaveType: { select: { name: true } } }
    })

    if (!request) {
        throw new AppError(
            "Leave request not found",
            404,
            "LEAVE_REQUEST_NOT_FOUND"
        );
    }

    if (request.employee_id !== employeeId) {
        throw new AppError(
            "Not allowed to perform this request",
            403,
            "FORBIDDEN"
        );
    }

    if (request.status !== "pending") {
        throw new AppError(
            "Only pending leave requests can be cancelled.",
            400,
            "CANNOT_CANCEL_REQUEST"
        );
    }

    const balanceyear = request.start_date.getFullYear()

    const cancelled = await prisma.$transaction(async (tx) => {

        await tx.leaveBalance.update({
            where: {
                employee_id_leave_type_id_year: {
                    employee_id: request.employee_id,
                    leave_type_id: request.leave_type_id,
                    year: balanceyear
                }
            },
            data: {
                pending_days: {
                    decrement: request.total_days
                }
            }
        })

        const cancelledRequest = await tx.leaveRequest.update({

            where: {
                id: requestId
            },
            data: {
                status: "cancelled",
                cancelled_at: new Date(),
            }
        });

        return cancelledRequest

    })

    // Let the reviewer know the request no longer needs action.
    await notifySafely(async () => {
        const reviewers = await getLeaveReviewerIds(request.employee_id, request.employee.manager_id);
        await createNotifications(reviewers, {
            type: "LEAVE",
            title: "Leave request cancelled",
            message: `${request.employee.first_name} ${request.employee.last_name} cancelled their ${request.leaveType.name} request for ${formatLeaveRange(request.start_date, request.end_date)}.`,
            link: "/leave",
        });
    });

    return cancelled;
}


export const getAdminLeaveStats = async () => {
    const today = new Date();

    const [
        totalRequests,
        pendingRequests,
        approvedLeaves,
        currentlyOnLeave,
    ] = await Promise.all([
        prisma.leaveRequest.count(),

        prisma.leaveRequest.count({
            where: {
                status: "pending",
            },
        }),

        prisma.leaveRequest.count({
            where: {
                status: "approved",
            },
        }),

        prisma.leaveRequest.count({
            where: {
                status: "approved",
                start_date: {
                    lte: today,
                },
                end_date: {
                    gte: today,
                },
            },
        }),
    ]);

    return {
        totalRequests,
        pendingRequests,
        approvedLeaves,
        currentlyOnLeave,
    };
};

export const getManagerLeaveStats = async (managerId: string) => {

    const today = new Date();

    const employeeFilter = {
        employee: {
            departments: {
                some: {
                    department: {
                        manager_id: managerId,
                    },
                },
            },
        },
    };

    const [
        totalRequests,
        pendingRequests,
        approvedRequests,
        currentlyOnLeave,
    ] = await Promise.all([
        prisma.leaveRequest.count({
            where: employeeFilter,
        }),

        prisma.leaveRequest.count({
            where: {
                status: "pending",
                ...employeeFilter,
            },
        }),

        prisma.leaveRequest.count({
            where: {
                status: "approved",
                ...employeeFilter,
            },
        }),

        prisma.leaveRequest.count({
            where: {
                status: "approved",
                start_date: {
                    lte: today,
                },
                end_date: {
                    gte: today,
                },
                ...employeeFilter,
            },
        }),
    ]);

    return {
        totalRequests,
        pendingRequests,
        approvedRequests,
        currentlyOnLeave,
    };
};


export const getEmployeeLeaveStats = async (employeeId: string) => {
    const today = new Date();

    const [
        totalRequests,
        pendingRequests,
        approvedLeaves,
        rejectedLeaves,
        currentlyOnLeave,
    ] = await Promise.all([
        prisma.leaveRequest.count({
            where: {
                employee_id: employeeId,
            },
        }),

        prisma.leaveRequest.count({
            where: {
                employee_id: employeeId,
                status: "pending",
            },
        }),

        prisma.leaveRequest.count({
            where: {
                employee_id: employeeId,
                status: "approved",
            },
        }),

        prisma.leaveRequest.count({
            where: {
                employee_id: employeeId,
                status: "rejected",
            },
        }),

        prisma.leaveRequest.count({
            where: {
                employee_id: employeeId,
                status: "approved",
                start_date: {
                    lte: today,
                },
                end_date: {
                    gte: today,
                },
            },
        }),
    ]);

    return {
        totalRequests,
        pendingRequests,
        approvedLeaves,
        rejectedLeaves,
        currentlyOnLeave,
    };
};

export const getCurrentlyOnLeave = async (user: User) => {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thirtyDaysFromNow = new Date(today);
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);



    let roleFilter = {};

    if (user.role === "admin" || user.role === "hr") {
        roleFilter = {};
    } else if (user.role === "manager") {
        roleFilter = {
            employee: {
                department: {
                    manager_id: user.id,
                },
            },
        };
    } else if (user.role === "employee") {
        roleFilter = {
            employee: {
                id: user.id,
            },
        };
    }

    const currentlyOnLeave = await prisma.leaveRequest.findMany({
        where: {
            status: "approved",
            start_date: {
                lte: today,
            },
            end_date: {
                gte: today,
            },
        },
        select: {
            id: true,
            start_date: true,
            end_date: true,
            total_days: true,
            status: true,
            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    avatar_url: true,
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
            end_date: "asc",
        },
        take: 20,
    });

    const OnLeave = await Promise.all(
        currentlyOnLeave.map(async (leave) => ({
            ...leave,
            total_days: Number(leave.total_days),
            employee: {
                ...leave.employee,
                avatar_url: await getAvatarUrl(leave.employee.avatar_url),
            },
        }))
    );

    return OnLeave;


};

export const getRecentLeaveRequest = async (user: User) => {
    let roleFilter = {};

    if (user.role === "admin" || user.role === "hr") {
        roleFilter = {};
    } else if (user.role === "manager") {
        roleFilter = {
            employee: {
                department: {
                    manager_id: user.id,
                },
            },
        };
    } else if (user.role === "employee") {
        roleFilter = {
            employee: {
                id: user.id,
            },
        };
    }

    const recentRequests = await prisma.leaveRequest.findMany({
        where: {
            ...roleFilter,
        },
        select: {
            id: true,
            start_date: true,
            end_date: true,
            total_days: true,
            status: true,
            created_at: true,

            employee: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    avatar_url: true,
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
        take: 5,
    });

    const formattedRequests = await Promise.all(
        recentRequests.map(async (request) => ({
            ...request,
            total_days: Number(request.total_days),
            employee: {
                ...request.employee,
                avatar_url: await getAvatarUrl(request.employee.avatar_url),
            },
        }))
    );

    return formattedRequests;
};