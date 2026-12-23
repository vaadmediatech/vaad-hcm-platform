import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { cancelLeaveRequest } from "../api/leave.api";
import type { ApiError } from "../types/leave.types";
import { invalidateLeaveData } from "./leaveCache";

export const useCancelLeaveRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cancelLeaveRequest(id),
    onSuccess: () => {
      toast.success("Leave request cancelled. The days are back in your balance.");
      void invalidateLeaveData(queryClient);
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || "Couldn't cancel this request.");
    },
  });
};
