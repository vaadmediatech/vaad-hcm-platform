import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import {
  createDocumentType,
  deleteDocument,
  deleteDocumentType,
  getDownloadUrl,
  setDocumentTypeActive,
  updateDocumentType,
  uploadDocument,
  verifyDocument,
} from "../api/documents.api";
import type { ApiError, DocumentTypePayload, UploadDocumentInput } from "../types/documents.types";
import { documentKeys } from "./useDocumentQueries";

/** After any change, refresh every documents view (and the dashboard counts). */
export const invalidateDocuments = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: documentKeys.all }),
    queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] }),
  ]);

/** The server's message for a failed request, or a fallback. */
export const errorMessage = (error: unknown, fallback = "Something went wrong. Please try again.") => {
  if (axios.isAxiosError<ApiError>(error)) {
    if (error.code === "ECONNABORTED") return "The upload took too long. Check your connection and try again.";
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
};

export const useUploadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UploadDocumentInput) => uploadDocument(input),
    onSuccess: () => invalidateDocuments(queryClient),
  });
};

export const useVerifyDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: "approved" | "rejected"; notes?: string }) =>
      verifyDocument(id, status, notes),
    onSuccess: (_doc, { status }) => {
      toast.success(status === "approved" ? "Document approved" : "Document rejected. They've been told why.");
      return invalidateDocuments(queryClient);
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Couldn't save the review."));
      return invalidateDocuments(queryClient);
    },
  });
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDocument(id),
    onSuccess: () => {
      toast.success("Document deleted");
      return invalidateDocuments(queryClient);
    },
    onError: (error) => toast.error(errorMessage(error, "Couldn't delete the document.")),
  });
};

/** Opens a short-lived download link in a new tab. */
export const useDownloadDocument = () =>
  useMutation({
    mutationFn: (id: string) => getDownloadUrl(id),
    onSuccess: (url) => {
      window.open(url, "_blank", "noopener,noreferrer");
    },
    onError: (error) => toast.error(errorMessage(error, "Couldn't get the file.")),
  });

export const useSaveDocumentType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: DocumentTypePayload }) =>
      id ? updateDocumentType(id, payload) : createDocumentType(payload),
    onSuccess: (_type, { id }) => {
      toast.success(id ? "Document type saved" : "Document type added");
      return invalidateDocuments(queryClient);
    },
  });
};

export const useSetDocumentTypeActive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => setDocumentTypeActive(id, isActive),
    onSuccess: (_type, { isActive }) => {
      toast.success(isActive ? "Turned on: people can upload it again" : "Turned off: no longer collected");
      return invalidateDocuments(queryClient);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
};

export const useDeleteDocumentType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDocumentType(id),
    onSuccess: () => {
      toast.success("Document type deleted");
      return invalidateDocuments(queryClient);
    },
    onError: (error) => toast.error(errorMessage(error, "Couldn't delete the document type.")),
  });
};
