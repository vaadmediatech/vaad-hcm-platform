import prisma from "../../config/prisma.ts"
import bcrypt from 'bcrypt'
import { randomInt } from "node:crypto";
import { notifyMembershipChanged } from "../department/department.notifications.ts";
import { AppError } from "../../errors/appError.ts";
import validator from 'validator'
import { ActivityAction, Prisma } from "@prisma/client";
import { FIXED_TERM_TYPES, type EmploymentType, type Gender, UpdateEmployeeDTO } from "./employee.validator.ts";
import { seedLeaveBalance } from "../leave/leave.service.ts";
import { syncLeaveBalancesSafely } from "../leave/leave.eligibility.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { createNotification } from "../notifications/notification.service.ts";


type UpdateEmployeeInput = {
    id: string;
    data: Partial<UpdateEmployeeDTO>;
    user: User
};

export type User = {
    id: string;
    role: "admin" | "hr" | "manager" | "employee";
};

export type CreateEmployeeType = {
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    job_title?: string;
    hire_date?: Date;
    manager_id?: string;
    department_id?: string;
    employment_type?: EmploymentType;
    contract_end_date?: Date;
    gender?: Gender | null;
};

const PASSWORD_SETS = [
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "abcdefghijkmnpqrstuvwxyz",
    "23456789",
    "!@#$%*?",
];

/**
 * A one-off password for a new account: 12 characters with at least one of each
 * set, no look-alike characters. Returned once to whoever created the employee.
 */
const generateTemporaryPassword = (length = 12): string => {
    const all = PASSWORD_SETS.join("");
    const chars = PASSWORD_SETS.map((set) => set[randomInt(set.length)]);

    while (chars.length < length) chars.push(all[randomInt(all.length)]);

    for (let i = chars.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join("");
};

/**
 * Next VAAD-#### code: one past the highest code in use. Counting rows would reuse a
 * code once anyone has been deleted, so read the highest number instead.
 */
const nextEmployeeCode = async (tx: Prisma.TransactionClient): Promise<string> => {
    const [row] = await tx.$queryRaw<{ max: number | null }[]>`
        SELECT MAX(CAST(SUBSTRING(employee_code FROM 6) AS INTEGER)) AS max
        FROM employees
        WHERE employee_code ~ '^VAAD-[0-9]+$'
    `;
    return `VAAD-${String((row?.max ?? 0) + 1).padStart(4, "0")}`;
};

const isEmployeeCodeClash = (error: unknown) =>
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    JSON.stringify(error.meta?.target ?? "").includes("employee_code");

const softDeactivate = async (id: string) => {
    return prisma.employee.update({
        where: { id },
        data: { status: "inactive" },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            status: true,
        },
    });
};


export const createEmployee = async (input: CreateEmployeeType) => {
    // Two people created at the same moment can pick the same code; try again with the next one.
    for (let attempt = 1; ; attempt++) {
        try {
            return await createEmployeeOnce(input);
        } catch (error) {
            if (attempt < 3 && isEmployeeCodeClash(error)) continue;
            throw error;
        }
    }
};

const createEmployeeOnce = async ({
    first_name,
    last_name,
    email,
    phone,
    job_title,
    hire_date,
    employment_type = "full-time",
    contract_end_date,
    gender,
}: CreateEmployeeType) => {
    return prisma.$transaction(async (tx) => {
        const existingEmployee = await tx.employee.findUnique({
            where: { email },
        });

        if (existingEmployee) {
            throw new AppError(
                "Employee already exists",
                409,
                "EMPLOYEE_ALREADY_EXISTS"
            );
        }

        if (!validator.isEmail(email)) {
            throw new AppError(
                "Invalid email format",
                400,
                "INVALID_EMAIL"
            );
        }

        if (!hire_date) {
            throw new AppError(
                "Hire date is required",
                400,
                "HIRE_DATE_REQUIRED"
            );
        }

        const temporaryPassword = generateTemporaryPassword();
        const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

        const employeeCode = await nextEmployeeCode(tx);

        const probationEndDate = new Date(hire_date);
        probationEndDate.setMonth(probationEndDate.getMonth() + 6);

        // Probation never runs past a fixed-term end date.
        if (contract_end_date && probationEndDate > contract_end_date) {
            probationEndDate.setTime(contract_end_date.getTime());
        }

        const employee = await tx.employee.create({
            data: {
                first_name,
                last_name,
                email,
                password_hash: hashedPassword,
                role: "employee",
                hire_date,
                phone,
                job_title,
                gender: gender ?? null,
                employee_code: employeeCode,
                probation_end_date: probationEndDate,
                employment_type,
                contract_end_date: FIXED_TERM_TYPES.includes(employment_type) ? contract_end_date : null,
            },
        });

        await seedLeaveBalance(tx, employee.id);

        // Notify the new employee.
        await createNotification(
            {
                userId: employee.id,
                title: "Welcome to VAAD!",
                message:
                    `Welcome, ${employee.first_name}! ` +
                    "Your employee account has been created successfully.",
                type: "EMPLOYEE",
                link: "/profile",
            },
            tx
        );

        // Find HR and admin recipients.
        const hrAndAdmins = await tx.employee.findMany({
            where: {
                role: {
                    in: ["hr", "admin"],
                },
                status: "active",
                id: {
                    not: employee.id,
                },
            },
            select: {
                id: true,
            },
        });

        // Notify HR and admins.
        await Promise.all(
            hrAndAdmins.map((recipient) =>
                createNotification(
                    {
                        userId: recipient.id,
                        title: "New Employee Added",
                        message:
                            `A new employee has been added: ` +
                            `${employee.first_name} ${employee.last_name}.`,
                        type: "EMPLOYEE",
                        link: `/employees/${employee.id}`,
                    },
                    tx
                )
            )
        );

        return {
            user: {
                id: employee.id,
                first_name: employee.first_name,
                last_name: employee.last_name,
                email: employee.email,
                hire_date: employee.hire_date,
                phone: employee.phone,
                job_title: employee.job_title,
                employeeCode: employee.employee_code,
                probationEndDate: employee.probation_end_date,
                contractEndDate: employee.contract_end_date,
            },
            temporaryPassword,
        };
    });
};

export const getEmployee = async (id: string, user: User) => {
    const employee = await prisma.employee.findUnique({
        where: { id },
        select: {
            id: true,
            employee_code: true,
            // Personal Information
            avatar_url: true,
            first_name: true,
            last_name: true,
            middle_name: true,
            email: true,
            gender: true,
            date_of_birth: true,
            nationality: true,
            phone: true,
            alternate_phone: true,
            residential_address: true,
            city: true,
            state_of_residence: true,
            // Emergency Contact
            emergency_contact_name: true,
            emergency_contact_relationship: true,
            emergency_contact_number: true,

            // Next of Kin
            next_of_kin_name: true,
            next_of_kin_relationship: true,
            next_of_kin_phone: true,
            next_of_kin_email: true,
            next_of_kin_address: true,

            // Employment Information
            job_title: true,
            job_description: true,
            role: true,
            status: true,
            employment_type: true,
            hire_date: true,
            probation_end_date: true,
            contract_end_date: true,
            date_exited: true,
            work_email: true,
            owns_personal_computer: true,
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
            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                },
            },
            // Payroll & Bank
            paye_id: true,
            bank_name: true,
            account_number: true,
            account_name: true,
            created_at: true,
            updated_at: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    // Authorization
    const isAdmin = user.role === "admin";
    const isHR = user.role === "hr";
    const isSelf = user.id === id;
    const isManager = user.role === "manager";

    if (!isAdmin && !isHR && !isSelf) {
        if (!isManager || employee.manager?.id !== user.id) {
            throw new AppError(
                "Forbidden",
                403,
                "FORBIDDEN"
            );
        }
    }
    const avatarUrl = await getAvatarUrl(employee.avatar_url);

    return {
        id: employee.id,
        employee_code: employee.employee_code,
        full_name: `${employee.first_name} ${employee.middle_name ? `${employee.middle_name} ` : ""}${employee.last_name}`,
        avatar_url: avatarUrl,
        personal: {
            first_name: employee.first_name,
            last_name: employee.last_name,
            middle_name: employee.middle_name,
            email: employee.email,
            gender: employee.gender,
            date_of_birth: employee.date_of_birth,
            nationality: employee.nationality,
            phone: employee.phone,
            alternate_phone: employee.alternate_phone,
            residential_address: employee.residential_address,
            city: employee.city,
            state_of_residence: employee.state_of_residence,
        },
        employment: {
            job_title: employee.job_title,
            job_description: employee.job_description,
            role: employee.role,
            status: employee.status,
            employment_type: employee.employment_type,
            hire_date: employee.hire_date,
            probation_end_date: employee.probation_end_date,
            contract_end_date: employee.contract_end_date,
            date_exited: employee.date_exited,
            work_email: employee.work_email,
            owns_personal_computer: employee.owns_personal_computer,

            departments: employee.departments.map((assignment) => ({
                id: assignment.department.id,
                name: assignment.department.name,
            })),

            manager: employee.manager
                ? {
                    id: employee.manager.id,
                    name: `${employee.manager.first_name} ${employee.manager.last_name}`,
                }
                : null,
        },
        emergency_contact: {
            name: employee.emergency_contact_name,
            relationship: employee.emergency_contact_relationship,
            phone: employee.emergency_contact_number,
        },
        next_of_kin: {
            name: employee.next_of_kin_name,
            relationship: employee.next_of_kin_relationship,
            phone: employee.next_of_kin_phone,
            email: employee.next_of_kin_email,
            address: employee.next_of_kin_address,
        },
        payroll: {
            paye_id: employee.paye_id,
            bank_name: employee.bank_name,
            account_number: employee.account_number,
            account_name: employee.account_name,
        },
        created_at: employee.created_at,
        updated_at: employee.updated_at,
    };
};

export const getMyProfile = async (user: User) => {
    const employee = await prisma.employee.findUnique({
        where: { id: user.id },
        select: {
            id: true,
            employee_code: true,

            // Personal Information
            avatar_url: true,
            first_name: true,
            last_name: true,
            middle_name: true,
            email: true,
            gender: true,
            date_of_birth: true,
            nationality: true,
            phone: true,
            alternate_phone: true,
            residential_address: true,
            city: true,
            state_of_residence: true,

            // Emergency Contact
            emergency_contact_name: true,
            emergency_contact_relationship: true,
            emergency_contact_number: true,

            // Next of Kin
            next_of_kin_name: true,
            next_of_kin_relationship: true,
            next_of_kin_phone: true,
            next_of_kin_email: true,
            next_of_kin_address: true,

            // Employment Information
            job_title: true,
            job_description: true,
            role: true,
            status: true,
            employment_type: true,
            hire_date: true,
            probation_end_date: true,
            contract_end_date: true,
            date_exited: true,
            work_email: true,
            owns_personal_computer: true,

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

            manager: {
                select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                },
            },

            // Payroll & Bank
            paye_id: true,
            bank_name: true,
            account_number: true,
            account_name: true,

            created_at: true,
            updated_at: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee profile not found",
            404,
            "EMPLOYEE_PROFILE_NOT_FOUND"
        );
    }

    const avatarUrl = await getAvatarUrl(employee.avatar_url);

    return {
        id: employee.id,
        employee_code: employee.employee_code,
        full_name: `${employee.first_name} ${employee.last_name}`,
        avatar_url: avatarUrl,

        personal: {
            first_name: employee.first_name,
            last_name: employee.last_name,
            middle_name: employee.middle_name,
            email: employee.email,
            gender: employee.gender,
            date_of_birth: employee.date_of_birth,
            nationality: employee.nationality,
            phone: employee.phone,
            alternate_phone: employee.alternate_phone,
            residential_address: employee.residential_address,
            city: employee.city,
            state_of_residence: employee.state_of_residence,
        },

        employment: {
            job_title: employee.job_title,
            job_description: employee.job_description,
            role: employee.role,
            status: employee.status,
            employment_type: employee.employment_type,
            hire_date: employee.hire_date,
            probation_end_date: employee.probation_end_date,
            contract_end_date: employee.contract_end_date,
            date_exited: employee.date_exited,
            work_email: employee.work_email,
            owns_personal_computer: employee.owns_personal_computer,

            departments: employee.departments.map(
                (assignment) => ({
                    id: assignment.department.id,
                    name: assignment.department.name,
                })
            ),

            manager: employee.manager
                ? {
                    id: employee.manager.id,
                    name: `${employee.manager.first_name} ${employee.manager.last_name}`,
                }
                : null,
        },

        emergency_contact: {
            name: employee.emergency_contact_name,
            relationship: employee.emergency_contact_relationship,
            phone: employee.emergency_contact_number,
        },
        next_of_kin: {
            name: employee.next_of_kin_name,
            relationship: employee.next_of_kin_relationship,
            phone: employee.next_of_kin_phone,
            email: employee.next_of_kin_email,
            address: employee.next_of_kin_address,
        },
        payroll: {
            paye_id: employee.paye_id,
            bank_name: employee.bank_name,
            account_number: employee.account_number,
            account_name: employee.account_name,
        },

        created_at: employee.created_at,
        updated_at: employee.updated_at,
    };
};

export const getAllEmployees = async (
    user: User,
    filters: {
        search?: string;
        department?: string;
        status?: string;
        employment_type?: EmploymentType;
        page?: number;
        limit?: number;
    }
) => {
    const { search, department, status, employment_type } = filters;

    const page = Math.max(
        1,
        Math.floor(Number(filters.page) || 1)
    );

    const limit = Math.min(
        100,
        Math.max(1, Math.floor(Number(filters.limit) || 7))
    );

    const skip = (page - 1) * limit;

    const isManager = user.role?.toLowerCase() === "manager";

    const whereClause: Prisma.EmployeeWhereInput = {};

    if (status && status !== "all") {
        whereClause.status = status;
    } else {
        whereClause.status = {
            notIn: ["terminated", "dismissed", "resigned"],
        };
    }
    if (employment_type) {
        whereClause.employment_type = employment_type;
    }

    // Managers can only see employees who report directly to them.
    if (isManager) {
        whereClause.manager_id = user.id;
    }
    // Search employee details and all assigned department names.
    if (search) {
        whereClause.OR = [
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
            {
                email: {
                    contains: search,
                    mode: "insensitive",
                },
            },
            {
                employee_code: {
                    contains: search,
                    mode: "insensitive",
                },
            },
            {
                departments: {
                    some: {
                        department: {
                            name: {
                                contains: search,
                                mode: "insensitive",
                            },
                        },
                    },
                },
            },
        ];
    }

    // Filter employees belonging to the selected department.
    // The department filter expects a department ID.
    if (department && department !== "all") {
        whereClause.departments = {
            some: {
                department_id: department,
            },
        };
    }

    const [employees, total] = await prisma.$transaction([
        prisma.employee.findMany({
            where: whereClause,
            skip,
            take: limit,

            select: {
                id: true,
                first_name: true,
                last_name: true,
                middle_name: true,
                email: true,
                phone: true,
                role: true,
                avatar_url: true,
                status: true,
                job_title: true,
                employment_type: true,
                hire_date: true,
                created_at: true,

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

                manager: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        middle_name: true,
                    },
                },
            },

            orderBy: [
                { first_name: "asc" },
                { last_name: "asc" },
                { id: "asc" },
            ],
        }),

        prisma.employee.count({
            where: whereClause,
        }),
    ]);

    const employeesWithAvatar = await Promise.all(
        employees.map(async (emp) => ({
            id: emp.id,
            first_name: emp.first_name,
            last_name: emp.last_name,
            middle_name: emp.middle_name,

            avatar_url: await getAvatarUrl(emp.avatar_url),

            email: emp.email,
            phone: emp.phone,
            role: emp.role,
            status: emp.status,
            job_title: emp.job_title,
            employment_type: emp.employment_type,
            hire_date: emp.hire_date,
            created_at: emp.created_at,

            departments: emp.departments.map(
                (assignment) => ({
                    id: assignment.department.id,
                    name: assignment.department.name,
                })
            ),

            manager: emp.manager
                ? {
                    id: emp.manager.id,
                    name: [
                        emp.manager.first_name,
                        emp.manager.last_name,
                    ]
                        .filter(Boolean)
                        .join(" "),
                }
                : null,
        }))
    );

    const totalPages = Math.ceil(total / limit);

    return {
        data: employeesWithAvatar,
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


export const updateEmployee = async ({
    id,
    data,
    user,
}: UpdateEmployeeInput) => {

    // 1. Find the employee being updated.
    const employee = await prisma.employee.findUnique({
        where: { id },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    // 2. Determine the user's permissions.
    const isAdmin = user.role === "admin";
    const isHR = user.role === "hr";
    const isSelf = user.id === id;

    // Fields that HR and Admin users can update.
    const employeeFields = [
        "first_name",
        "last_name",
        "middle_name",
        "gender",
        "date_of_birth",
        "nationality",
        "phone",
        "alternate_phone",
        "email",
        "residential_address",
        "city",
        "state_of_residence",
        "emergency_contact_name",
        "emergency_contact_relationship",
        "emergency_contact_number",
        "next_of_kin_name",
        "next_of_kin_relationship",
        "next_of_kin_phone",
        "next_of_kin_email",
        "next_of_kin_address",
        "role",
        "job_title",
        "job_description",
        "department_ids",
        "manager_id",
        "work_email",
        "status",
        "employment_type",
        "hire_date",
        "probation_end_date",
        "contract_end_date",
        "date_exited",
        "owns_personal_computer",
        "paye_id",
        "bank_name",
        "account_number",
        "account_name",
    ];

    // Fields an employee can update on their own profile.
    const selfAllowedFields = [
        "avatar_url",
        "phone",
        "alternate_phone",
        "residential_address",
        "city",
        "state_of_residence",
        "emergency_contact_name",
        "emergency_contact_relationship",
        "emergency_contact_number",
        "next_of_kin_name",
        "next_of_kin_relationship",
        "next_of_kin_phone",
        "next_of_kin_email",
        "next_of_kin_address",
    ];

    // Reject users who are neither HR/Admin nor the employee themselves.
    if (!isAdmin && !isHR && !isSelf) {
        throw new AppError(
            "You are not allowed to update this employee",
            403,
            "FORBIDDEN"
        );
    }

    // Admin can edit anyone. HR can edit others fully, but on their own record
    // only the self-service fields (so they cannot change their own role, status or pay).
    const hasFullEdit = isAdmin || (isHR && !isSelf);
    const allowedFields = hasFullEdit ? employeeFields : selfAllowedFields;

    const invalidFields = Object.keys(data).filter(
        (key) => !allowedFields.includes(key)
    );

    if (invalidFields.length > 0) {
        throw new AppError(
            `You are not allowed to update: ${invalidFields.join(", ")}`,
            403,
            "FORBIDDEN_FIELDS"
        );
    }

    // Only admins change system roles (sending the current role unchanged is fine).
    if (!isAdmin && data.role !== undefined && data.role !== employee.role) {
        throw new AppError(
            "Only an admin can change system roles",
            403,
            "ROLE_CHANGE_FORBIDDEN"
        );
    }

    if (data.manager_id && data.manager_id === id) {
        throw new AppError(
            "An employee cannot be their own manager",
            400,
            "INVALID_MANAGER"
        );
    }

    // 3. Validate employee exit status and exit date.
    const exitStatuses = [
        "resigned",
        "terminated",
        "dismissed",
    ] as const;

    const nextStatus = data.status ?? employee.status;

    const isExitStatus = exitStatuses.includes(
        nextStatus as (typeof exitStatuses)[number]
    );

    const nextExitDate =
        data.date_exited !== undefined
            ? data.date_exited
            : employee.date_exited;

    // Require an exit date for exit statuses.
    if (isExitStatus && !nextExitDate) {
        throw new AppError(
            "An exit date is required for resigned, terminated, or dismissed employees",
            400,
            "EXIT_DATE_REQUIRED"
        );
    }

    // Reject a newly supplied exit date for non-exit statuses.
    if (!isExitStatus && data.date_exited) {
        throw new AppError(
            "An exit date can only be set for resigned, terminated, or dismissed employees",
            400,
            "INVALID_EXIT_DATE"
        );
    }

    // Fixed-term staff need an end date after their hire date; other types never keep one.
    const nextType = (data.employment_type ?? employee.employment_type) as EmploymentType;
    const isFixedTerm = FIXED_TERM_TYPES.includes(nextType);
    const nextEndDate =
        data.contract_end_date !== undefined ? data.contract_end_date : employee.contract_end_date;
    const nextHireDate = data.hire_date !== undefined ? data.hire_date : employee.hire_date;

    if (isFixedTerm && !nextEndDate) {
        throw new AppError(
            "An end date is required for contract and intern staff",
            400,
            "CONTRACT_END_DATE_REQUIRED"
        );
    }

    if (isFixedTerm && nextEndDate && nextHireDate && nextEndDate <= nextHireDate) {
        throw new AppError(
            "The end date must be after the hire date",
            400,
            "INVALID_CONTRACT_END_DATE"
        );
    }

    // Track whether the employee's status is changing.
    const statusChanged =
        data.status !== undefined &&
        data.status !== employee.status;

    // Separate department assignments from ordinary employee fields.
    const { department_ids, ...employeeData } = data;

    if (!isFixedTerm) {
        employeeData.contract_end_date = null;
    }


    // Clear the exit date when reactivating an inactive employee.
    if (
        data.status === "active" &&
        employee.status === "inactive"
    ) {
        employeeData.date_exited = null;
    }

    // Track whether the reporting manager is changing.
    const isManagerChange =
        data.manager_id !== undefined &&
        data.manager_id !== employee.manager_id;

    // 4. Perform all database updates and related records in one transaction.
    // Filled inside the transaction; used for department notifications afterwards.
    let addedDepartmentIds: string[] = [];
    let removedDepartmentIds: string[] = [];
    // A pure membership change (e.g. from the department page) gets the
    // department notifications only, not the generic "profile updated" ones.
    const onlyDepartmentsChanged =
        department_ids !== undefined && Object.keys(employeeData).length === 0;

    const result = await prisma.$transaction(async (tx) => {
        // Load the employee's existing department assignments.
        const existingAssignments =
            await tx.employeeDepartment.findMany({
                where: { employee_id: id },
                include: {
                    department: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });

        const previousDepartmentIds = existingAssignments.map(
            (assignment) => assignment.department_id
        );

        let assignedDepartmentNames: string[] = [];
        let removedDepartmentNames: string[] = [];

        // Check the employee's active salary before updating their record.
        let activeSalary = null;

        if (isExitStatus && nextExitDate) {
            const dateExited = new Date(String(nextExitDate));

            activeSalary = await tx.employeeSalary.findFirst({
                where: {
                    employeeId: id,
                    endDate: null,
                },
                orderBy: {
                    effectiveDate: "desc",
                },
            });

            if (
                activeSalary &&
                dateExited < activeSalary.effectiveDate
            ) {
                throw new AppError(
                    "Exit date cannot be earlier than the salary effective date.",
                    400,
                    "INVALID_SALARY_END_DATE"
                );
            }
        }

        // Update the employee's ordinary fields.
        const updatedEmployee = await tx.employee.update({
            where: { id },
            data: employeeData,
        });

        // End the active salary structure when the employee exits.
        if (isExitStatus && nextExitDate && activeSalary) {
            await tx.employeeSalary.update({
                where: {
                    id: activeSalary.id,
                },
                data: {
                    endDate: new Date(String(nextExitDate)),
                },
            });
        }
        // 5. Update department assignments when department_ids is provided.
        if (department_ids !== undefined) {
            // Remove duplicate department IDs.
            const uniqueDepartmentIds = [...new Set(department_ids)];

            // Verify that every requested department exists.
            const departments = await tx.department.findMany({
                where: {
                    id: { in: uniqueDepartmentIds },
                },
                select: {
                    id: true,
                    name: true,
                },
            });

            if (departments.length !== uniqueDepartmentIds.length) {
                throw new AppError(
                    "One or more departments do not exist",
                    400,
                    "INVALID_DEPARTMENTS"
                );
            }

            // Compare old and new assignments to identify changes.
            const previousIdSet = new Set(previousDepartmentIds);
            const nextIdSet = new Set(uniqueDepartmentIds);

            assignedDepartmentNames = departments
                .filter(
                    (department) => !previousIdSet.has(department.id)
                )
                .map((department) => department.name);

            removedDepartmentNames = existingAssignments
                .filter(
                    (assignment) =>
                        !nextIdSet.has(assignment.department_id)
                )
                .map((assignment) => assignment.department.name);

            addedDepartmentIds = uniqueDepartmentIds.filter((departmentId) => !previousIdSet.has(departmentId));
            removedDepartmentIds = previousDepartmentIds.filter((departmentId) => !nextIdSet.has(departmentId));

            // Replace existing assignments with the new assignments.
            await tx.employeeDepartment.deleteMany({
                where: { employee_id: id },
            });

            if (uniqueDepartmentIds.length > 0) {
                await tx.employeeDepartment.createMany({
                    data: uniqueDepartmentIds.map((department_id) => ({
                        employee_id: id,
                        department_id,
                    })),
                });
            }
        }

        // 6. Prepare the activity log.
        let action: ActivityAction = "UPDATED";

        let description =
            `Employee ${updatedEmployee.first_name} ` +
            `${updatedEmployee.last_name} was updated`;

        // Retrieve the name of the person performing the update.
        const performer = await tx.employee.findUnique({
            where: { id: user.id },
            select: {
                first_name: true,
                last_name: true,
            },
        });

        const performerName =
            `${performer?.first_name ?? "Unknown"} ` +
            `${performer?.last_name ?? "User"}`;

        // Record department assignments or removals in the activity log.
        if (assignedDepartmentNames.length > 0) {
            action = "DEPARTMENT_ASSIGNED";

            description =
                `${performerName} assigned ` +
                `${updatedEmployee.first_name} ${updatedEmployee.last_name} ` +
                `to ${assignedDepartmentNames.join(", ")}`;
        } else if (removedDepartmentNames.length > 0) {
            action = "DEPARTMENT_REMOVED";

            description =
                `${performerName} removed ` +
                `${updatedEmployee.first_name} ${updatedEmployee.last_name} ` +
                `from ${removedDepartmentNames.join(", ")}`;
        }

        // 7. Prepare specific notifications for resignation and dismissal.
        // These notifications are used only when the status actually changes.
        const exitNotificationConfig = {
            resigned: {
                title: "Employee Resignation Recorded",
                message:
                    `${updatedEmployee.first_name} ` +
                    `${updatedEmployee.last_name} has been marked as resigned.`,
            },
            dismissed: {
                title: "Employee Dismissed",
                message:
                    `${updatedEmployee.first_name} ` +
                    `${updatedEmployee.last_name} has been dismissed.`,
            },
        } as const;

        const exitNotification =
            statusChanged &&
                (updatedEmployee.status === "resigned" ||
                    updatedEmployee.status === "dismissed")
                ? exitNotificationConfig[
                updatedEmployee.status as "resigned" | "dismissed"
                ]
                : null;

        // Use specific exit notifications or fall back to generic updates.
        const notificationTitle =
            exitNotification?.title ?? "Employee Profile Updated";

        const employeeNotificationMessage =
            exitNotification?.message ??
            "Your employee profile has been updated.";

        const hrNotificationMessage =
            exitNotification?.message ??
            `${updatedEmployee.first_name} ${updatedEmployee.last_name}'s profile has been updated.`;

        // 8. Notify the employee whose profile was updated.
        if (!onlyDepartmentsChanged) await createNotification(
            {
                userId: updatedEmployee.id,
                title: notificationTitle,
                message: employeeNotificationMessage,
                type: "EMPLOYEE",
                link: "/profile",
            },
            tx
        );

        // 9. Notify all active HR/Admin users except the affected employee.
        const hrAndAdmins = onlyDepartmentsChanged ? [] : await tx.employee.findMany({
            where: {
                role: { in: ["hr", "admin"] },
                status: "active",
                id: { not: updatedEmployee.id },
            },
            select: { id: true },
        });

        await Promise.all(
            hrAndAdmins.map((recipient) =>
                createNotification(
                    {
                        userId: recipient.id,
                        title: notificationTitle,
                        message: hrNotificationMessage,
                        type: "EMPLOYEE",
                        link: `/employees/${updatedEmployee.id}`,
                    },
                    tx
                )
            )
        );

        // 10. Notify the new manager when the reporting manager changes.
        if (
            isManagerChange &&
            updatedEmployee.manager_id &&
            updatedEmployee.manager_id !== updatedEmployee.id
        ) {
            await createNotification(
                {
                    userId: updatedEmployee.manager_id,
                    title: "Employee Assigned to You",
                    message:
                        `${updatedEmployee.first_name} ` +
                        `${updatedEmployee.last_name} has been assigned to you.`,
                    type: "EMPLOYEE",
                    link: `/employees/${updatedEmployee.id}`,
                },
                tx
            );
        }

        // 11. Create an activity log entry.
        // ActivityLog still uses department_id, so use the first assigned
        // department or null when the employee has no department.
        const currentDepartmentIds =
            department_ids !== undefined
                ? [...new Set(department_ids)]
                : previousDepartmentIds;

        await tx.activityLog.create({
            data: {
                action,
                entity_type: "EMPLOYEE",
                entity_id: updatedEmployee.id,
                description,
                performed_by: user.id,
                department_id: currentDepartmentIds[0] ?? null,
            },
        });

        // 12. Fetch the updated employee with their department details.
        // 12. Fetch the updated employee with minimal department details.
        const employeeWithDepartments = await tx.employee.findUnique({
            where: { id },
            include: {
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
        });

        if (!employeeWithDepartments) {
            throw new AppError(
                "Employee not found",
                404,
                "EMPLOYEE_NOT_FOUND"
            );
        }

        // Return only the department fields needed by the client.
        return {
            ...employeeWithDepartments,
            departments: employeeWithDepartments.departments.map(
                (assignment) => assignment.department
            ),
        };

    });

    await notifyMembershipChanged(result, addedDepartmentIds, removedDepartmentIds, user.id);

    // Gender, employment type, hire date or status decide which leave types apply.
    if (["gender", "employment_type", "hire_date", "status"].some((field) => field in data)) {
        await syncLeaveBalancesSafely({ employeeIds: [id] });
    }

    // 13. Remove sensitive data before returning the employee.
    const { password_hash, ...safeEmployee } = result;

    return safeEmployee;
};

export const deactivateEmployee = async (id: string, user: User) => {
    const employee = await prisma.employee.findUnique({
        where: { id },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            manager_id: true,
            status: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    if (employee.status === "inactive") {
        throw new AppError(
            "Already inactive",
            400,
            "ALREADY_INACTIVE"
        );
    }

    const isAdmin = user.role === "admin";
    const isHR = user.role === "hr";
    const isManager = user.role === "manager";

    // Authorization must happen before deactivation.
    if (isManager && employee.manager_id !== user.id) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    if (!isAdmin && !isHR && !isManager) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    // Deactivate only after authorization succeeds.
    const result = await softDeactivate(id);


    // Notify the deactivated employee.
    const notificationTasks: Promise<unknown>[] = [
        createNotification({
            userId: employee.id,
            title: "Account Deactivated",
            message:
                "Your VAAD account has been deactivated. " +
                "Please contact HR if you believe this is a mistake.",
            type: "EMPLOYEE",
        }),
    ];

    // Exclude the affected employee to avoid duplicate notifications.
    const hrAndAdmins = await prisma.employee.findMany({
        where: {
            role: { in: ["hr", "admin"] },
            status: "active",
            id: { not: employee.id },
        },
        select: { id: true },
    });

    for (const recipient of hrAndAdmins) {
        notificationTasks.push(
            createNotification({
                userId: recipient.id,
                title: "Employee Deactivated",
                message:
                    `${employee.first_name} ${employee.last_name}'s ` +
                    "account has been deactivated.",
                type: "EMPLOYEE",
                link: `/employees/${employee.id}`,
            })
        );
    }

    const results = await Promise.allSettled(notificationTasks);

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                `Deactivation notification ${index} failed:`,
                result.reason
            );
        }
    });

    return result;
};



export const terminateEmployee = async (id: string, user: User) => {
    const employee = await prisma.employee.findUnique({
        where: { id },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            manager_id: true,
            status: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    if (employee.status === "terminated") {
        throw new AppError(
            "Employee already terminated",
            400,
            "ALREADY_TERMINATED"
        );
    }

    const isAdmin = user.role === "admin";
    const isHR = user.role === "hr";
    const isManager = user.role === "manager";

    // Check permissions before making changes.
    if (isManager && employee.manager_id !== user.id) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    if (!isAdmin && !isHR && !isManager) {
        throw new AppError("Forbidden", 403, "FORBIDDEN");
    }

    // Terminate the employee.
    const result = await prisma.employee.update({
        where: { id },
        data: {
            status: "terminated",
        },
    });


    // Notify the terminated employee.
    const notificationTasks: Promise<unknown>[] = [
        createNotification({
            userId: employee.id,
            title: "Employment Terminated",
            message:
                "Your employment status at VAAD has been marked as terminated. " +
                "Please contact HR if you have questions.",
            type: "EMPLOYEE",
        }),
    ];

    // Notify all active HR/Admin employees, including the actor.
    // Exclude the affected employee to avoid duplicate notifications.
    const hrAndAdmins = await prisma.employee.findMany({
        where: {
            role: { in: ["hr", "admin"] },
            status: "active",
            id: { not: employee.id },
        },
        select: { id: true },
    });

    for (const recipient of hrAndAdmins) {
        notificationTasks.push(
            createNotification({
                userId: recipient.id,
                title: "Employee Terminated",
                message:
                    `${employee.first_name} ${employee.last_name}'s ` +
                    "employment status has been marked as terminated.",
                type: "EMPLOYEE",
                link: `/employees/${employee.id}`,
            })
        );
    }

    const results = await Promise.allSettled(notificationTasks);

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                `Termination notification ${index} failed:`,
                result.reason
            );
        }
    });


    return result;
};

export const getManagers = async (user: User) => {
    if (user.role !== "admin" && user.role !== "hr") {
        throw new AppError(
            "You do not have permission to access this resource.",
            403,
            "FORBIDDEN"
        );
    }

    const managers = await prisma.employee.findMany({
        where: {
            role: {
                in: ["manager", "hr", "admin"],
            },
            status: "active",
        },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
            role: true,
        },
    });

    return managers;
};
