import { Download, FileText, LoaderCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { useDownloadPayslip } from "../hooks/useDownloadPayslip";
import { useMyPayslips } from "../hooks/useMyPayslips";

const BRAND_COLOR = "#1078A9";

const currency = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
});

const formatPeriod = (month: number, year: number) =>
    new Date(year, month - 1, 1).toLocaleDateString("en-NG", {
        month: "long",
        year: "numeric",
    });

/** The signed-in user's own payslips, with a download button for each. */
const MyPayslips = () => {
    const { data: payslips, isLoading, isError, refetch } = useMyPayslips();
    const { mutate: download, isPending, variables: downloadingId } = useDownloadPayslip();

    return (
        <Card className="gap-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <CardHeader className="border-b border-slate-100 px-5 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl"
                            style={{ backgroundColor: `${BRAND_COLOR}12`, color: BRAND_COLOR }}
                        >
                            <FileText className="h-5 w-5" />
                        </div>

                        <div>
                            <CardTitle className="text-base font-semibold text-slate-900">
                                Payslips
                            </CardTitle>
                            <p className="mt-1 text-sm text-slate-500">
                                Download your monthly payslips.
                            </p>
                        </div>
                    </div>

                    <Badge
                        variant="outline"
                        className="w-fit rounded-full border-[#1078A9]/20 bg-[#1078A9]/5 px-3 py-1 text-[#1078A9]"
                    >
                        {payslips?.length ?? 0} {payslips?.length === 1 ? "Payslip" : "Payslips"}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="p-5">
                {isLoading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((item) => (
                            <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />
                        ))}
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                        <p className="text-sm font-medium text-slate-800">Unable to load payslips</p>
                        <p className="mt-1 text-sm text-slate-500">Please try again.</p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-4 border-[#1078A9]/30 text-[#1078A9] hover:bg-[#1078A9]/5"
                            onClick={() => refetch()}
                        >
                            Try Again
                        </Button>
                    </div>
                ) : !payslips || payslips.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <h3 className="text-sm font-semibold text-slate-800">No Payslips Yet</h3>
                        <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
                            Your payslips will appear here once a payroll you're part of has
                            been processed.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {payslips.map((payslip) => {
                            const isDownloading = isPending && downloadingId === payslip.payslipId;
                            const Icon = isDownloading ? LoaderCircle : Download;

                            return (
                                <li
                                    key={payslip.payslipId}
                                    className="flex items-center justify-between gap-4 py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-slate-900">
                                            {formatPeriod(payslip.month, payslip.year)}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Net pay {currency.format(Number(payslip.netPay))}
                                        </p>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isDownloading}
                                        onClick={() => download(payslip.payslipId)}
                                        className="shrink-0 border-[#1078A9]/30 text-[#1078A9] hover:bg-[#1078A9]/5"
                                        aria-label={`Download payslip for ${formatPeriod(payslip.month, payslip.year)}`}
                                    >
                                        <Icon className={isDownloading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                                        Download
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
};

export default MyPayslips;
