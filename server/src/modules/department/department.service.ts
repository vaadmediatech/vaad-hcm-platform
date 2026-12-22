import prisma from "../../config/prisma.ts"
import { getAvatarUrl } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import { User } from "../employees/employee.service.ts";
import { AssignDepartmentManagerDto, CreateDepartmentDto, UpdateDepartmentDto } from "./department.validator.ts"
import { notifyDepartmentCreated, notifyDepartmentUpdated, notifyManagerChanged } from "./department.notifications.ts";

export const createDepartment = async (data: CreateDepartmentDto, actorId?: string) => {

    const existingDepartment = await prisma.department.findUnique({
        where: {
            name: data.name
        }
    })

    if (existingDepartment) {
        throw new AppError(
            "Department already exists.",
            409,
            "DUPLICATE_DEPARTMENT");
    }

    const department = await prisma.department.create({
        data: {
            name: data.name,
            description: data.description,
            status: data.status,
        },
    });

    if (actorId) await notifyDepartmentCreated(department, actorId);

    return department;

}


export const getDepartmentById = async (id: string, user: User) => {
    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission to access this resource.",
            403,
            "FORBIDDEN"
        );
    }

    const department = await prisma.department.findUnique({
        where: { id },
        include: {
            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    avatar_url: true,
                },
            },
            employees: {
                // Terminated staff are history, not headcount (matches the list endpoint).
                where: { employee: { status: { not: "terminated" } } },
                select: {
                    employee: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            avatar_url: true,
                        },
                    },
                },
            },
        },
    });

    if (!department) {
        throw new AppError(
            "Department not found.",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    const { manager, employees, ...departmentData } = department;

    const formattedManager = manager
        ? {
            ...manager,
            avatar_url: await getAvatarUrl(manager.avatar_url),
        }
        : null;

    const formattedEmployees = await Promise.all(
        employees.map(async ({ employee }) => ({
            ...employee,
            avatar_url: await getAvatarUrl(employee.avatar_url),
        }))
    );

    return {
        ...departmentData,
        manager: formattedManager,
        employees: formattedEmployees,
        employee_count: formattedEmployees.length,
    };
};


export const getDepartments = async (user: User) => {
    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission to access this resource.",
            403,
            "FORBIDDEN"
        );
    }

    const departments = await prisma.department.findMany({
        include: {
            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    avatar_url: true,
                },
            },
            employees: {
                where: {
                    employee: {
                        status: {
                            not: "terminated",
                        },
                    },
                },
                select: {
                    employee_id: true,
                },
            },
        },
    });

    const formattedDepartments = await Promise.all(
        departments.map(async ({ employees, manager, ...department }) => {
            const managerAvatarUrl = await getAvatarUrl(manager?.avatar_url);

            return {
                ...department,
                employee_count: employees.length,
                manager: manager
                    ? {
                        ...manager,
                        avatar_url: managerAvatarUrl,
                    }
                    : null,
            };
        })
    );

    return formattedDepartments;
};


type UpdateDepartmentInput = {
    id: string;
    data: Partial<UpdateDepartmentDto>;
    user: User
};


export const updateDepartment = async ({
    id,
    data,
    user
}: UpdateDepartmentInput) => {

    const department = await prisma.department.findUnique({
        where: { id }
    });

    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    const canUpdateDepartment =
        user.role === "admin" || user.role === "hr";

    if (!canUpdateDepartment) {
        throw new AppError(
            "You are not allowed to update departments",
            403,
            "FORBIDDEN"
        );
    }

    const updatedDepartment = await prisma.department.update({
        where: { id },
        data,
    });

    const profileFields = [
        "reports_to",
        "role_purpose",
        "core_responsibilities",
        "key_outputs",
        "kpis",
        "decision_authority",
        "backup_continuity",
    ] as const;

    await notifyDepartmentUpdated(
        {
            before: department,
            after: updatedDepartment,
            profileChanged: profileFields.some(
                (field) =>
                    data[field] !== undefined &&
                    JSON.stringify(data[field]) !== JSON.stringify(department[field])
            ),
        },
        user.id
    );

    if (data.manager_id !== undefined && data.manager_id !== department.manager_id) {
        await notifyManagerChanged(updatedDepartment, updatedDepartment.manager_id, department.manager_id, user.id);
    }

    return updatedDepartment;
};


type AssignDepartmentManagerInput = {
    id: string;
    data: AssignDepartmentManagerDto;
    user: User;
};


export const assignDepartmentManager = async ({
    id,
    data,
    user,
}: AssignDepartmentManagerInput) => {
    const { manager_id } = data;

    // 1. Check department exists
    const department = await prisma.department.findUnique({
        where: { id },
    });

    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    // 2. Check authorization
    const canAssignManager =
        user.role === "admin" || user.role === "hr";

    if (!canAssignManager) {
        throw new AppError(
            "You are not allowed to assign department managers",
            403,
            "FORBIDDEN"
        );
    }

    // 3. Check employee exists and is active
    const employee = await prisma.employee.findUnique({
        where: { id: manager_id },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    if (employee.status !== "active") {
        throw new AppError(
            "Only active employees can be assigned as department managers",
            400,
            "EMPLOYEE_NOT_ACTIVE"
        );
    }
    // 4. Only managers, HR and Admin can manage departments
    const allowedRoles = ["manager", "hr", "admin"];

    if (!allowedRoles.includes(employee.role)) {
        throw new AppError(
            "Only employees with manager, HR or Admin roles can be assigned as department managers",
            400,
            "INVALID_MANAGER"
        );
    }

    // 5. Assign manager
    // An employee can manage multiple departments.
    const updatedDepartment = await prisma.department.update({
        where: { id },
        data: {
            manager_id,
        },
        select: {
            id: true,
            name: true,
            description: true,
            status: true,
            manager_id: true,
            created_at: true,
            updated_at: true,
            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    email: true,
                    job_title: true,
                    role: true,
                    status: true,
                },
            },
        },
    });

    await notifyManagerChanged(updatedDepartment, manager_id, department.manager_id, user.id);

    return updatedDepartment;
};

export const teamMembers = async (departmentId: string) => {
    const department = await prisma.department.findUnique({
        where: {
            id: departmentId,
        },
        include: {
            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                    job_title: true,
                    avatar_url: true,
                    status: true,
                },
            },
            employees: {
                // Terminated staff are history, not headcount (matches the list endpoint).
                where: { employee: { status: { not: "terminated" } } },
                select: {
                    employee: {
                        select: {
                            id: true,
                            first_name: true,
                            last_name: true,
                            job_title: true,
                            avatar_url: true,
                            status: true,
                        },
                    },
                },
            },
        },
    });

    if (!department) {
        throw new AppError(
            "Department not found.",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    const manager = department.manager
        ? {
            ...department.manager,
            avatar_url: await getAvatarUrl(department.manager.avatar_url),
        }
        : null;

    const members = await Promise.all(
        department.employees
            .map(({ employee }) => employee)
            .filter((employee) => employee.id !== department.manager_id)
            .map(async (employee) => ({
                ...employee,
                avatar_url: await getAvatarUrl(employee.avatar_url),
            }))
    );

    return {
        manager,
        members,
    };
};



export const removeDepartmentManager = async (
    departmentId: string,
    user: User
) => {

    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission to perform this action.",
            403,
            "FORBIDDEN"
        );
    }

    const department = await prisma.department.findUnique({
        where: {
            id: departmentId,
        },
    });

    if (!department) {
        throw new AppError(
            "Department not found.",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    if (!department.manager_id) {
        throw new AppError(
            "This department has no manager assigned.",
            400,
            "NO_MANAGER_ASSIGNED"
        );
    }

    const updated = await prisma.department.update({
        where: {
            id: departmentId,
        },
        data: {
            manager_id: null,
        },
    });

    await notifyManagerChanged(updated, null, department.manager_id, user.id);

    return updated;
};

export const teamRecentActivities = async (departmentId: string) => {
    const activities = await prisma.activityLog.findMany({
        where: {
            department_id: departmentId,
        },
        orderBy: {
            created_at: "desc",
        },
        take: 10,
        include: {
            user: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                },
            },
        },
    });

    return activities;
};

export const getDepartmentStats = async (departmentId: string) => {

    const employees = await prisma.employee.findMany({
        where: {
            departments: {
                some: {
                    department_id: departmentId
                }
            },
            status: {
                not: "terminated",
            },
        },
        select: {
            id: true,
            status: true,
            leaveRequests: {
                where: {
                    status: "approved",
                    start_date: {
                        lte: new Date(),
                    },
                    end_date: {
                        gte: new Date(),
                    },
                },
                select: {
                    id: true,
                },
            },
        },
    });

    const total = employees.length;

    const onLeave = employees.filter(
        (employee) => employee.leaveRequests.length > 0
    ).length;

    const active = employees.filter(
        (employee) =>
            employee.status === "active" &&
            employee.leaveRequests.length === 0
    ).length;

    const inactive = total - active - onLeave

    return {
        total,
        active: {
            count: active,
            percentage: total
                ? Math.round((active / total) * 100)
                : 0,
        },

        onLeave: {
            count: onLeave,
            percentage: total
                ? Math.round((onLeave / total) * 100)
                : 0,
        },
        inactive: {
            count: inactive,
            percentage: total
                ? Math.round((inactive / total) * 100)
                : 0,
        }

    };
};