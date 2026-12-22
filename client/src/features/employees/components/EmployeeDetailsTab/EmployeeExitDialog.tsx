import { useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, CalendarDays, Loader2 } from "lucide-react";

import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

export type EmployeeExitStatus =
    | "resigned"
    | "terminated"
    | "dismissed";

interface EmployeeExitDialogProps {
    open: boolean;
    employeeName: string;
    status: EmployeeExitStatus;
    onOpenChange: (open: boolean) => void;
    onConfirm: (exitDate: string) => void;
    isPending?: boolean;
}

const exitConfig: Record<
    EmployeeExitStatus,
    {
        title: string;
        action: string;
        description: string;
    }
> = {
    resigned: {
        title: "Record resignation?",
        action: "Record resignation",
        description: "Their status will be changed to resigned.",
    },
    terminated: {
        title: "Terminate employee?",
        action: "Terminate",
        description: "Their status will be changed to terminated.",
    },
    dismissed: {
        title: "Dismiss employee?",
        action: "Dismiss",
        description: "Their status will be changed to dismissed.",
    },
};

const EmployeeExitDialog = ({
    open,
    employeeName,
    status,
    onOpenChange,
    onConfirm,
    isPending = false,
}: EmployeeExitDialogProps) => {
    const [exitDate, setExitDate] = useState<Date | undefined>();

    const config = exitConfig[status];

    const handleOpenChange = (nextOpen: boolean) => {
        if (isPending) return;

        if (!nextOpen) {
            setExitDate(undefined);
        }

        onOpenChange(nextOpen);
    };

    const handleConfirm = () => {
        if (!exitDate || isPending) return;

        onConfirm(format(exitDate, "yyyy-MM-dd"));
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent size="sm" className="max-w-md">
                <DialogHeader icon={<AlertTriangle />} tone="danger">
                    <DialogTitle>{config.title}</DialogTitle>
                    <DialogDescription>
                        This applies to{" "}
                        <span className="font-medium text-foreground">{employeeName}</span>.{" "}
                        {config.description}
                    </DialogDescription>
                </DialogHeader>

                <DialogBody className="space-y-2 sm:pl-20">
                    <Label htmlFor="exit-date">
                        Exit date <span className="text-red-600">*</span>
                    </Label>

                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                id="exit-date"
                                type="button"
                                variant="outline"
                                size="lg"
                                disabled={isPending}
                                className="w-full justify-start text-left font-normal"
                            >
                                <CalendarDays aria-hidden="true" className="text-muted" />
                                {exitDate ? (
                                    format(exitDate, "PPP")
                                ) : (
                                    <span className="text-muted">Select exit date</span>
                                )}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-auto bg-white p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={exitDate}
                                onSelect={setExitDate}
                                disabled={(date) => date > new Date()}
                                className="rounded-md bg-white"
                            />
                        </PopoverContent>
                    </Popover>

                    <p className="text-xs text-muted">The employee's effective last day.</p>
                </DialogBody>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="px-4"
                        onClick={() => handleOpenChange(false)}
                        disabled={isPending}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="button"
                        variant="danger"
                        size="lg"
                        className="px-4"
                        onClick={handleConfirm}
                        disabled={isPending || !exitDate}
                    >
                        {isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
                        {isPending ? "Saving…" : config.action}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default EmployeeExitDialog;
