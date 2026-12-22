import { NextFunction, Request, Response } from "express";
import { createEmployee, deactivateEmployee, getAllEmployees, getEmployee, getManagers, getMyProfile, terminateEmployee, updateEmployee } from "./employee.service.ts"
import { AppError } from "../../errors/appError.ts";
import { getContractsEnding } from "./contract.service.ts";
import { startOnboardingForNewHire } from "../onboarding/onboarding.progress.service.ts";
import { createEmployeeSchema, contractsEndingQuerySchema, getAllEmployeesSchema, getEmployeeSchema, updateEmployeeSchema } from "./employee.validator.ts";


export const createEmployeeController = async (req: Request, res: Response) => {

    const parsed = createEmployeeSchema.safeParse(req.body);

    if (!parsed.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            parsed.error.flatten()
        );
    }

    const result = await createEmployee({
        ...parsed.data,
        hire_date: new Date(parsed.data.hire_date),
        contract_end_date: parsed.data.contract_end_date
            ? new Date(parsed.data.contract_end_date)
            : undefined,
    });

    // Every new hire gets the onboarding checklist straight away.
    await startOnboardingForNewHire(result.user.id, req.user!.id);

    return res.status(201).json({
        success: true,
        message: "Employee created successfully",
        data: result.user,
        // Shown once to whoever created the account; it is never stored or sent again.
        temporaryPassword: result.temporaryPassword,
    });
};


export const getEmployeeController = async (req: Request, res: Response) => {
    const parsed = getEmployeeSchema.safeParse(req.params);

    if (!parsed.success) {
        throw new AppError("Invalid employee ID", 400, "VALIDATION_ERROR");
    }

    const user = req.user;

    if (!user) {
        throw new AppError("Unauthorized", 401, "NO_USER");
    }

    const employee = await getEmployee(parsed.data.id, user);


    return res.status(200).json({
        success: true,
        data: employee,
    });
};

export const getMyProfileController = async (
    req: Request,
    res: Response
) => {
    const user = req.user;

    if (!user) {
        throw new AppError("Unauthorized", 401, "NO_USER");
    }

    const employee = await getMyProfile(user);

    return res.status(200).json({
        success: true,
        data: employee,
    });
};



export const getAllEmployeesController = async (
    req: Request,
    res: Response
) => {
    const parsed = getAllEmployeesSchema.safeParse(req.query);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid query parameters",
            errors: parsed.error.flatten(),
        });
    }

    const user = req.user;

    if (!user) {
        throw new AppError("Unauthorized", 401, "NO_USER");
    }

    const result = await getAllEmployees(user, parsed.data);

    return res.status(200).json({
        success: true,
        count: result.data.length,
        data: result.data,
        pagination: result.pagination,
    });
};


export const updateEmployeeController = async (
    req: Request,
    res: Response
) => {
    const parsed = updateEmployeeSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: parsed.error.flatten(),
        });
    }

    const updated = await updateEmployee({
        id: req.params.id as string,
        data: parsed.data,
        user: req.user!,
    });

    return res.status(200).json({
        success: true,
        message: "Employee updated successfully",
        data: updated,
    });
};

export const deactivateEmployeeController = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401, "NO_USER");
    }

    const { id } = req.params;

    if (typeof id !== "string") {
        throw new AppError("Invalid employee ID", 400, "INVALID_ID");
    }

    const result = await deactivateEmployee(id, req.user);

    return res.status(200).json({
        success: true,
        message: "Employee deactivated successfully",
        data: result,
    });
}

export const terminateEmployeeController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {

        if (!req.user) {
            throw new AppError("Unauthorized", 401, "NO_USER");
        }

        const { id } = req.params;

        if (typeof id !== "string") {
            throw new AppError("Invalid employee ID", 400, "INVALID_ID");
        }

        if (!req.user) {
            throw new AppError("Unauthorized", 401, "NO_USER");
        }
        const employee = await terminateEmployee(id, req.user!);

        return res.status(200).json({
            success: true,
            message: "Employee terminated successfully",
            data: employee,
        });
    } catch (error) {
        next(error);
    }
};

export const getManagersController = async (req: Request, res: Response) => {

    const managers = await getManagers(req.user!);

    return res.status(200).json({
        success: true,
        data: managers,
    });

}

/* GET /api/employees/contracts-ending?days=60 — admin/HR see everyone, managers their reports. */
export const getContractsEndingController = async (req: Request, res: Response) => {
    const user = req.user;
    if (!user) throw new AppError("Unauthorized", 401, "NO_USER");

    const { days } = contractsEndingQuerySchema.parse(req.query);
    const data = await getContractsEnding({
        days,
        managerId: user.role === "manager" ? user.id : undefined,
    });

    return res.status(200).json({ success: true, data });
};
