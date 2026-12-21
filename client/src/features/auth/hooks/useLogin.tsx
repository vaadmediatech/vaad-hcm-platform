import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { login } from "../api/auth.api";

import { useAuthStore } from "@/store/auth.store";

export function useLogin() {

  const saveLogin = useAuthStore((state) => state.login);

  return useMutation({
    mutationFn: login,

    onSuccess(response) {
      saveLogin(
        response.data.user,
        response.data.token
      );

      toast.success("Welcome back!");
    },

    onError(error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const serverMessage = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;

      // Lockouts and disabled accounts carry a message the user needs to see.
      if ((status === 429 || status === 403) && serverMessage) {
        toast.error(serverMessage);
        return;
      }

      toast.error(
        "Invalid email or password."
      );
    },
  });
}