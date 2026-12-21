import prisma from "../config/prisma.ts";
import { AppError } from "../errors/appError.ts";

type RequestingUser = {
    id: string;
    role: string;
};

/**
 * Throws 403 unless the requesting user may access records belonging to
 * `employeeId`:
 * - admin / hr: any employee
 * - anyone: their own records
 * - manager: employees who report directly to them (employee.manager_id)
 */
export const assertCanAccessEmployee = async (
    user: RequestingUser,
    employeeId: string,
): Promise<void> => {
    if (user.role === "admin" || user.role === "hr") return;
    if (user.id === employeeId) return;

    if (user.role === "manager") {
        const employee = await prisma.employee.findUnique({
            where: { id: employeeId },
            select: { manager_id: true },
        });

        if (employee?.manager_id === user.id) return;
    }

    throw new AppError(
        "You are not authorized to access this record",
        403,
        "FORBIDDEN",
    );
};
