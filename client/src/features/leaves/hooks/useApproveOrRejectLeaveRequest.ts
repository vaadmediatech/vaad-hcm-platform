import { AxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { approveOrRejectLeaveRequest } from "../api/leave.api";
import { invalidateLeaveData } from "./leaveCache";
import type { ApiError, ApproveOrRejectLeaveRequestPayload } from "../types/leave.types";


export const useApproveOrRejectLeaveRequest = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: string;
            payload: ApproveOrRejectLeaveRequestPayload;
        }) => approveOrRejectLeaveRequest(id, payload),

        onSuccess: (_, variables) => {
            if (variables.payload.action === "APPROVE") {
                toast.success("Leave approved. The employee has been notified.");
            } else {
                toast.success("Leave declined. The employee has been notified.");
            }
            
            void invalidateLeaveData(queryClient);
        },

        onError: (error: AxiosError<ApiError>) => {
            toast.error(
                error.response?.data?.message ||
                    "Failed to update leave request"
            );
        },
    });
};