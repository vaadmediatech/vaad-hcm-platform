import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitLeaveRequest } from "../api/leave.api";
import { invalidateLeaveData } from "./leaveCache";

export const useSubmitLeaveRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitLeaveRequest,
    onSuccess: () => {
      void invalidateLeaveData(queryClient);
    },
  });
};
