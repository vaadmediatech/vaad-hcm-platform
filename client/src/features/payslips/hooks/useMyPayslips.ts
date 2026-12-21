import { useQuery } from "@tanstack/react-query";
import { getMyPayslipsApi } from "../api/payslip.api";

export const useMyPayslips = () => {
    return useQuery({
        queryKey: ["my-payslips"],
        queryFn: getMyPayslipsApi,
    });
};
