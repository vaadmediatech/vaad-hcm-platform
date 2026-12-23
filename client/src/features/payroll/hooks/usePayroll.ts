import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import {
    approvePayroll,
    calculatePayroll,
    deletePayroll,
    downloadBankSchedule,
    generatePayslips,
    getMyPayslips,
    getPayroll,
    getPayrollOverview,
    getPayrollPayslips,
    getPayrolls,
    getPayslipDownloadUrl,
    preparePayroll,
    processPayroll,
    reopenPayroll,
    reviewPayroll,
} from "../api/payroll.api";
import type { PayrollDetails, PayrollDetailsParams, PayrollListParams } from "../types/payroll.types";
import { periodLabel } from "../utils/payrollFormat";

export const payrollKeys = {
    all: ["payroll"] as const,
    overview: () => [...payrollKeys.all, "overview"] as const,
    list: (params: PayrollListParams) => [...payrollKeys.all, "list", params] as const,
    run: (id: string, params?: PayrollDetailsParams) => [...payrollKeys.all, "run", id, params ?? {}] as const,
    payslips: (id: string, params?: object) => [...payrollKeys.all, "payslips", id, params ?? {}] as const,
    mine: () => [...payrollKeys.all, "mine"] as const,
};

export const errorMessage = (error: unknown, fallback = "Something went wrong. Please try again.") =>
    axios.isAxiosError<{ message?: string }>(error) ? (error.response?.data?.message ?? fallback) : fallback;

const refresh = (queryClient: QueryClient) =>
    Promise.all([
        queryClient.invalidateQueries({ queryKey: payrollKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] }),
    ]);

/* Queries */

export const usePayrollOverview = () => useQuery({ queryKey: payrollKeys.overview(), queryFn: getPayrollOverview });

export const usePayrollList = (params: PayrollListParams) =>
    useQuery({ queryKey: payrollKeys.list(params), queryFn: () => getPayrolls(params), placeholderData: keepPreviousData });

export const usePayrollRun = (id: string | null, params: PayrollDetailsParams) =>
    useQuery({
        queryKey: payrollKeys.run(id ?? "", params),
        queryFn: () => getPayroll(id!, params),
        enabled: Boolean(id),
        placeholderData: keepPreviousData,
        // Payslips are created in the background after paying: check back until they're all there.
        refetchInterval: (query) => {
            const run = query.state.data as PayrollDetails | undefined;
            return run?.status === "PROCESSED" && run.payslips.pending > 0 ? 4000 : false;
        },
    });

export const usePayrollPayslips = (id: string | undefined, params: { page: number; limit: number; search?: string }) =>
    useQuery({
        queryKey: payrollKeys.payslips(id ?? "", params),
        queryFn: () => getPayrollPayslips(id!, params),
        enabled: Boolean(id),
        placeholderData: keepPreviousData,
        refetchInterval: (query) => ((query.state.data?.summary.missing ?? 0) > 0 ? 4000 : false),
    });

export const useMyPayslips = () => useQuery({ queryKey: payrollKeys.mine(), queryFn: getMyPayslips });

/* Mutations */

export const usePreparePayroll = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ month, year }: { month: number; year: number }) => preparePayroll(month, year),
        onSuccess: (result) => {
            if (result.calculationError) toast.warning("Payroll created, but it couldn't be calculated", { description: result.calculationError });
            else toast.success(`${periodLabel(result.year, result.month)} payroll calculated`);
            return refresh(queryClient);
        },
    });
};

type Step = "calculate" | "review" | "approve" | "reopen" | "process" | "delete";

const STEP: Record<Step, { run: (id: string) => Promise<unknown>; success: string }> = {
    calculate: { run: calculatePayroll, success: "Payroll recalculated" },
    review: { run: reviewPayroll, success: "Marked as reviewed. Admins have been asked to approve it." },
    approve: { run: approvePayroll, success: "Payroll approved. It's ready to pay." },
    reopen: { run: reopenPayroll, success: "Payroll reopened for changes" },
    process: { run: processPayroll, success: "Payroll marked as paid. Payslips are being created." },
    delete: { run: deletePayroll, success: "Payroll deleted" },
};

/** One hook for every step of a run; errors are returned for the dialog to show. */
export const usePayrollStep = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ step, id }: { step: Step; id: string }) => STEP[step].run(id),
        onSuccess: (_data, { step }) => {
            toast.success(STEP[step].success);
            return refresh(queryClient);
        },
    });
};

export const useGeneratePayslips = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: generatePayslips,
        onSuccess: (result) => {
            if (result.failedCount > 0) toast.error(`${result.failedCount} payslip(s) couldn't be created. Try again.`);
            else toast.success("All payslips are ready");
            return refresh(queryClient);
        },
        onError: (error) => toast.error(errorMessage(error, "Couldn't create the payslips.")),
    });
};

export const useBankSchedule = () =>
    useMutation({
        mutationFn: downloadBankSchedule,
        onSuccess: (missing) => {
            if (missing > 0) toast.warning(`Bank schedule downloaded. ${missing} ${missing === 1 ? "person has" : "people have"} no bank details.`);
            else toast.success("Bank schedule downloaded");
        },
        onError: (error) => toast.error(errorMessage(error, "Couldn't download the bank schedule.")),
    });

export const useDownloadPayslip = () =>
    useMutation({
        mutationFn: getPayslipDownloadUrl,
        onSuccess: (url) => {
            window.location.assign(url);
        },
        onError: (error) => toast.error(errorMessage(error, "Couldn't download the payslip.")),
    });
