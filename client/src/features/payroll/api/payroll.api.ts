import { api } from "@/lib";
import type {
    ApiEnvelope,
    GenerateResult,
    MyPayslip,
    PayrollDetails,
    PayrollDetailsParams,
    PayrollList,
    PayrollListParams,
    PayrollOverview,
    PayslipList,
    PrepareResult,
} from "../types/payroll.types";

const data = async <T>(request: Promise<{ data: ApiEnvelope<T> }>) => (await request).data.data;
const run = (id: string) => `/api/payrolls/${encodeURIComponent(id)}`;

export const getPayrollOverview = () => data<PayrollOverview>(api.get("/api/payrolls/overview"));
export const getPayrolls = (params: PayrollListParams) => data<PayrollList>(api.get("/api/payrolls", { params }));
export const getPayroll = async (id: string, params: PayrollDetailsParams) =>
    (await data<{ payroll: PayrollDetails }>(api.get(run(id), { params }))).payroll;

/** Creates the month's run and calculates it straight away. */
export const preparePayroll = (month: number, year: number) =>
    data<PrepareResult>(api.post("/api/payrolls/prepare", { month, year, calculate: true }));

export const calculatePayroll = (id: string) => data<unknown>(api.post(`${run(id)}/calculate`));
export const reviewPayroll = (id: string) => data<unknown>(api.patch(`${run(id)}/review`));
export const approvePayroll = (id: string) => data<unknown>(api.patch(`${run(id)}/approve`));
export const reopenPayroll = (id: string) => data<unknown>(api.patch(`${run(id)}/reopen`));
export const processPayroll = (id: string) => data<unknown>(api.post(`${run(id)}/process`));
export const deletePayroll = async (id: string) => {
    await api.delete(run(id));
};

/** Downloads the bank schedule CSV. Returns how many people have no bank details. */
export const downloadBankSchedule = async (id: string) => {
    const response = await api.get<Blob>(`${run(id)}/bank-schedule`, { responseType: "blob" });
    const disposition = String(response.headers["content-disposition"] ?? "");
    const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] ?? "bank-schedule.csv";
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return Number(response.headers["x-missing-bank-details"] ?? 0);
};

/* Payslips */
export const getPayrollPayslips = (id: string, params: { page?: number; limit?: number; search?: string }) =>
    data<PayslipList>(api.get(`${run(id)}/payslips`, { params }));
export const generatePayslips = (id: string) => data<GenerateResult>(api.post(`${run(id)}/payslips/generate`));
export const getMyPayslips = () => data<MyPayslip[]>(api.get("/api/payslips/me"));
export const getPayslipDownloadUrl = async (payslipId: string) =>
    (await data<{ downloadUrl: string }>(api.get(`/api/payslips/${encodeURIComponent(payslipId)}/download`))).downloadUrl;
