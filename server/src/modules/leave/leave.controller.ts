import { Request, Response } from "express"
import { approveOrRejectParamsSchema, approveOrRejectSchema, cancelLeaveRequestParamsSchema, CreateLeaveTypeSchema, employeeIdParamsSchema, getLeaveBalanceParamsSchema, getLeaveRequestSchema, getLeaveSchema, submitRequestSchema, updateLeaveTypeSchema } from "./leave.validator.ts"
import { AppError } from "../../errors/appError.ts";
import { approveOrRejectRequest, cancelRequest, createLeaveTypes, deleteLeaveTypes, getAdminLeaveStats, getAllLeaveBalances, getAllLeaveTypes, getCurrentlyOnLeave, getEmployeeLeaveBalance, getEmployeeLeaveStats, getLeaveRequestById, getLeaveRequests, getLeaveTypes, getManagerLeaveStats, getMyLeaveBalance, getRecentLeaveRequest, getTeamLeaveBalances, submitLeaveRequests, updateLeaveTypes } from "./leave.service.ts";
import z from "zod";
import { LeaveStats } from "./leave.types.ts";
import { assertCanAccessEmployee } from "../../utils/access.ts";




export const createLeaveTypesController = async (req: Request, res: Response) => {

    const parsed = CreateLeaveTypeSchema.safeParse(req.body)

    if (!parsed.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsed.error)
        );
    }

    if (!req.user) {
        throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }

    const result = await createLeaveTypes({
        ...parsed.data,
        user: {
            id: req.user.id,
            role: req.user.role as "admin" | "manager" | "employee",
        },
    });

    return res.status(201).json({
        success: true,
        message: "Leave created successfully",
        data: result
    });

}

export const updateLeaveTypesController = async (
  req: Request,
  res: Response,

) => {

    const validatedData = updateLeaveTypeSchema.parse(req.body);

    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!id) {
      throw new AppError(
        "Leave type ID is required.",
        400,
        "INVALID_LEAVE_TYPE_ID"
      );
    }

    if (!req.user) {
      throw new AppError(
        "Authentication required.",
        401,
        "UNAUTHORIZED"
      );
    }

    const leaveType = await updateLeaveTypes({
      id,
      ...validatedData,
            max_carryover_days: validatedData.max_carryover_days ?? undefined,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Leave type updated successfully.",
      data: leaveType,
    });

};

export const getLeaveTypesController = async (req: Request, res: Response) => {

    const parsed = getLeaveSchema.safeParse(req.params)

    if (!parsed.success) throw new AppError("Invalid Leave ID", 400, "VALIDATION_ERROR");


    const user = req.user;

    if (!user) {
        throw new AppError("Unauthorized", 401, "NO_USER");
    }

    const result = await getLeaveTypes(parsed.data.id, user)

    return res.status(200).json({
        success: true,
        data: result,
    });

}

export const deleteLeaveTypesController = async (
  req: Request,
  res: Response,
) => {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!id) {
      throw new AppError(
        "Leave type ID is required.",
        400,
        "INVALID_LEAVE_TYPE_ID"
      );
    }

    if (!req.user) {
      throw new AppError(
        "Authentication required.",
        401,
        "UNAUTHORIZED"
      );
    }

    const deletedLeaveType = await deleteLeaveTypes({
      id,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Leave type deleted successfully.",
      data: deletedLeaveType,
    });
  } 


export const getAllLeaveTypesController = async (req: Request, res: Response) => {

    const leaveTypes = await getAllLeaveTypes();

    return res.status(200).json({
        success: true,
        count: leaveTypes.length,
        data: leaveTypes,
    });
}

export const getMyLeaveBalanceController = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(
            "Unauthorized",
            401,
            "UNAUTHORIZED"
        );
    }

    const userId = req.user.id;

    const result = await getMyLeaveBalance(userId);

    return res.status(200).json({
        success: true,
        data: result,
    });
};


export const getTeamLeaveBalancesController = async (req: Request, res: Response) => {


    if (!req.user) {
        throw new AppError(
            "Unauthorized",
            401,
            "UNAUTHORIZED"
        );
    }

    const userId = req.user.id;

    const teamBalances = await getTeamLeaveBalances(userId)



    return res.status(200).json({
        success: true,
        data: teamBalances,
    });

}

export const getAllLeaveBalancesController = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }

    const search =
        typeof req.query.search === "string"
            ? req.query.search.trim()
            : undefined;

    const departmentId =
        typeof req.query.departmentId === "string"
            ? req.query.departmentId
            : undefined;

    const leaveTypeId =
        typeof req.query.leaveTypeId === "string"
            ? req.query.leaveTypeId
            : undefined;

    const page =
        typeof req.query.page === "string"
            ? Number(req.query.page)
            : 1;

    const limit =
        typeof req.query.limit === "string"
            ? Number(req.query.limit)
            : 7;

    const result = await getAllLeaveBalances({
        search,
        departmentId,
        leaveTypeId,
        page,
        limit,
    });

    return res.status(200).json({
        success: true,
        ...result,
    });
};

export const getEmployeeLeaveBalanceController = async (
    req: Request,
    res: Response
) => {

    const parsed = employeeIdParamsSchema.safeParse(req.params);

    if (!parsed.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsed.error)
        );
    }

    if (!req.user) {
        throw new AppError(
            "Unauthorized",
            401,
            "UNAUTHORIZED"
        );
    }

    const { id } = parsed.data;

    // Managers may only see their direct reports' balances (and their own).
    await assertCanAccessEmployee(req.user, id);

    const balances = await getEmployeeLeaveBalance(id);

    return res.status(200).json({
        success: true,
        data: balances,
    });
};

export const getLeaveRequestsController = async (
    req: Request,
    res: Response
) => {
    const parsed = getLeaveRequestSchema.safeParse(req.query);

    if (!parsed.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsed.error)
        );
    }

    if (!req.user) {
        throw new AppError(
            "Unauthorized",
            401,
            "UNAUTHORIZED"
        );
    }

    const result = await getLeaveRequests({
        user: {
            id: req.user.id,
            role: req.user.role as "admin" | "manager" | "employee",
        },
        ...parsed.data,
    });

    return res.status(200).json({
        success: true,
        ...result,
    });
};
export const getLeaveRequestByIdController = async (req: Request, res: Response) => {

    const { id } = req.params

    if (typeof id !== "string") {
        res.status(400).json({
            success: false,
            message: "Invalid leave request ID",
        });
        return;
    }


    if (!req.user) {
        throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }

    const leaveRequest = await getLeaveRequestById(id, req.user)

    res.status(200).json({
        success: true,
        message: "Leave request retrieved successfully",
        data: leaveRequest,
    });

}

export const submitLeaveRequestsController = async (req: Request, res: Response) => {

    const parsed = submitRequestSchema.safeParse(req.body)

    if (!parsed.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsed.error)
        );
    }

    if (!req.user) {
        throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }


    const result = await submitLeaveRequests(req.user.id, parsed.data);


    return res.status(201).json({
        success: true,
        message: "Leave Request Submited Successfully",
        data: result
    });
}

export const approveOrRejectRequestController = async (
    req: Request,
    res: Response
) => {

    const parsedParams = approveOrRejectParamsSchema.safeParse(req.params);

    if (!parsedParams.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsedParams.error)
        );
    }

    const parsedBody = approveOrRejectSchema.safeParse(req.body);

    if (!parsedBody.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsedBody.error)
        );
    }

    const requestId = parsedParams.data.id;

    const { action } = parsedBody.data;

    if (!req.user) {
        throw new AppError(
            "Unauthorized",
            401,
            "UNAUTHORIZED"
        );
    }
    const role = req.user.role
    const managerId = req.user.id;

    await approveOrRejectRequest(
        action,
        requestId,
        role,
        managerId,
        action === "REJECT"
            ? parsedBody.data.rejectionReason
            : undefined
    );

    return res.status(200).json({
        success: true,
        message:
            action === "APPROVE"
                ? "Leave request approved successfully."
                : "Leave request rejected successfully.",
    });
};

export const cancelRequestController = async (req: Request, res: Response) => {

    const parsedParams = cancelLeaveRequestParamsSchema.safeParse(req.params)

    if (!parsedParams.success) {
        throw new AppError(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            z.treeifyError(parsedParams.error)
        );
    }

    const requestId = parsedParams.data.id;
    const employeeId = req.user!.id;

    const result = await cancelRequest(requestId, employeeId);

    return res.status(200).json({
        success: true,
        message: "Leave request cancelled successfully.",
        data: result
    });
}

export const getLeaveStats = async (req: Request, res: Response) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
    }

    const { role, id } = req.user;

    let stats: LeaveStats;

    switch (role) {
        case "admin":
        case "hr":
            stats = await getAdminLeaveStats();
            break;

        case "manager":
            stats = await getManagerLeaveStats(id);
            break;

        case "employee":
            stats = await getEmployeeLeaveStats(id);
            break;

        default:
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this dashboard.",
            });
    }

    return res.status(200).json({
        success: true,
        message: "Leave statistics retrieved successfully.",
        data: stats,
    });
};

export const getCurrentlyOnLeaveController = async (req: Request, res: Response) => {

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
    }

    const currentlyOnLeave = await getCurrentlyOnLeave(req.user)

    return res.status(200).json({
        success: true,
        message: "Currently On Leave retrieved successfully.",
        data: currentlyOnLeave,
    });

}
export const getRecentLeaveRequestController = async (req: Request, res: Response) => {

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
    }

    const recentRequests = await getRecentLeaveRequest(req.user)

    return res.status(200).json({
        success: true,
        message: "Recent Leave Requests retrieved successfully.",
        data: recentRequests,
    });

}