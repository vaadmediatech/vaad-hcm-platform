import { isAxiosError } from "axios";

interface ErrorBody {
  code?: string;
  message?: string;
  detail?: { properties?: Record<string, { errors?: string[] }> } | null;
}

/** The server's error code and a message fit to show, from any request error. */
export const readAuthError = (error: unknown, fallback: string) => {
  if (!isAxiosError<ErrorBody>(error)) return { code: undefined, message: fallback };

  if (!error.response) {
    return {
      code: "NETWORK",
      message: "We couldn't reach the server. Check your connection and try again.",
    };
  }

  const body = error.response.data;
  const fieldMessage = body?.detail?.properties
    ? Object.values(body.detail.properties).find((field) => field.errors?.length)?.errors?.[0]
    : undefined;

  return { code: body?.code, message: fieldMessage || body?.message || fallback };
};
