import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { FileUp, Upload } from "lucide-react";
import { useEmployee } from "@/features/employees/hooks/useEmployee";
import { useUploadEmployeeDocument } from "../hooks/useUploadEmployeeDocuments";
import ButtonLoader from "@/components/common/ButtonLoader";
import { toast } from "sonner";
import { useDocumentTypes } from "../hooks/useDocumentsTypes";

interface UploadDocumentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const UploadDocumentDialog = ({
    open,
    onOpenChange,
}: UploadDocumentDialogProps) => {

    const { data: employees } = useEmployee({});
    const { data: documentTypes } = useDocumentTypes();
    const uploadDocumentMutation = useUploadEmployeeDocument();

    const [employeeId, setEmployeeId] = useState("");
    const [documentTypeId, setDocumentTypeId] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [expiryDate, setExpiryDate] = useState("");
    const [notes, setNotes] = useState("");

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {

        const file = event.target.files?.[0];

        if (file) {
            setSelectedFile(file);
        }

    };

    const handleUpload = () => {

        if (!employeeId || !documentTypeId || !selectedFile) {
            toast.error("Please select an employee, document type, and file.");
            return;
        }

        uploadDocumentMutation.mutate(
            {
                employeeId,
                documentTypeId,
                file: selectedFile,
                expiryDate: expiryDate || undefined,
                notes: notes || undefined,
            },
            {
                onSuccess: () => {
                    toast.success("Document uploaded successfully.");
                    setEmployeeId("");
                    setDocumentTypeId("");
                    setSelectedFile(null);
                    setExpiryDate("");
                    setNotes("");
                    onOpenChange(false);
                },

                onError: (error) => {
                    toast.error(
                        error instanceof Error
                            ? error.message
                            : "Failed to upload document."
                    );
                },
            }
        );
    };

    const isUploading = uploadDocumentMutation.isPending;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent size="md">
                {/* Header */}
                    <DialogHeader icon={<FileUp />}>
<DialogTitle>
                                Upload Document
                            </DialogTitle>

                            <DialogDescription>
                                Add a document to an employee's personnel record.
                            </DialogDescription>
</DialogHeader>

                {/* Form */}
                <DialogBody className="space-y-4">
                    {/* Employee & Document Type */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="employee"
                                className="text-xs font-medium text-gray-700"
                            >
                                Employee
                            </Label>

                            <Select
                                value={employeeId}
                                onValueChange={setEmployeeId}
                            >
                                <SelectTrigger
                                    id="employee"
                                    className="h-10 w-full rounded-lg border-gray-200 bg-white text-sm"
                                >
                                    <SelectValue placeholder="Select employee" />
                                </SelectTrigger>

                                <SelectContent>
                                    {employees?.data.map((employee) => (
                                        <SelectItem
                                            key={employee.id}
                                            value={employee.id}
                                        >
                                            {employee.first_name}{" "}
                                            {employee.last_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="documentType"
                                className="text-xs font-medium text-gray-700"
                            >
                                Document Type
                            </Label>

                            <Select
                                value={documentTypeId}
                                onValueChange={setDocumentTypeId}
                            >
                                <SelectTrigger
                                    id="documentType"
                                    className="h-10 w-full rounded-lg border-gray-200 bg-white text-sm"
                                >
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>

                                <SelectContent>
                                    {documentTypes?.map((type) => (
                                        <SelectItem
                                            key={type.id}
                                            value={type.id}
                                        >
                                            {type.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    {/* File Upload */}
                    <div className="space-y-1.5">
                        <label htmlFor="file" className="group grid h-20 w-full min-w-0 cursor-pointer grid-cols-[36px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-lg border-2 border-dashed border-gray-200 bg-gray-50/60 px-4 transition hover:border-primary/40 hover:bg-primary/5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm ring-1 ring-gray-100 group-hover:text-primary">
                                <Upload className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 overflow-hidden">
                                <p
                                    title={selectedFile?.name}
                                    style={{
                                        display: "block",
                                        maxWidth: "100%",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                    }}
                                    className="text-sm font-medium text-gray-700"
                                >
                                    {selectedFile?.name || "Click to upload"}
                                </p>

                                <p className="text-xs text-gray-500">
                                    PDF, JPG, JPEG or PNG
                                </p>
                            </div>

                            <Input
                                id="file"
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                        </label>
                    </div>
                    {/* Expiry & Notes */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="expiryDate"
                                className="text-xs font-medium text-gray-700"
                            >
                                Expiry Date
                            </Label>

                            <Input
                                id="expiryDate"
                                type="date"
                                value={expiryDate}
                                onChange={(event) => setExpiryDate(event.target.value)}
                                className="h-10 rounded-lg border-gray-200 text-sm"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="notes"
                                className="text-xs font-medium text-gray-700"
                            >
                                Notes
                            </Label>

                            <Input
                                id="notes"
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                placeholder="Optional note"
                                maxLength={500}
                                className="h-10 rounded-lg border-gray-200 text-sm"
                            />
                        </div>
                    </div>

                    <p className="-mt-1 text-[11px] text-gray-400">
                        Maximum file size depends on the selected document type.
                    </p>
                </DialogBody>

                {/* Footer */}
              <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isUploading}
                        className="h-9 rounded-lg border-gray-200 bg-white px-4 text-sm cursor-pointer"
                    >
                        Cancel
                    </Button>

                    <Button
                        type="button"
                        onClick={handleUpload}
                        disabled={!employeeId || !documentTypeId || !selectedFile || isUploading
                        }
                        className="h-9 rounded-lg px-4 text-sm text-white shadow-sm"
                    >
                        <Upload className="mr-2 h-3.5 w-3.5" />
                        {isUploading ? <ButtonLoader text="Uploading..." /> : "Upload Document"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default UploadDocumentDialog;