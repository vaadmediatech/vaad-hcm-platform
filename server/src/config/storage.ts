
import { Storage } from "@google-cloud/storage";
import { AppError } from "../errors/appError.ts";

const storage = new Storage();

function getBucket() {
  const bucketName = process.env.STORAGE_BUCKET;

  if (
    process.env.STORAGE_PROVIDER !== "gcs" ||
    !bucketName
  ) {
    throw new AppError(
      "File storage is unavailable or not configured",
      503,
      "SERVICE_UNAVAILABLE"
    );
  }

  return storage.bucket(bucketName);
}

// Upload file
export async function uploadFileToS3(
  key: string,
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  const file = getBucket().file(key);

  await file.save(buffer, {
    resumable: false,
    metadata: {
      contentType: mimeType,
      cacheControl: "private, no-store",
    },
  });

  return key;
}

// Generate temporary access URL
export async function getPresignedUrl(
  key: string,
  expiresIn: number = 900,
  fileName: string = "document"
): Promise<string> {
  const file = getBucket().file(key);

  const safeFileName = encodeURIComponent(fileName)
    .replace(/['()*]/g, (char) =>
      "%" + char.charCodeAt(0).toString(16).toUpperCase()
    );

  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + expiresIn * 1000,
    responseDisposition:
      `inline; filename*=UTF-8''${safeFileName}`,
  });

  return url;
}

// Delete file
export async function deleteFromStorage(
  key: string
): Promise<void> {
  await getBucket().file(key).delete({
    ignoreNotFound: true,
  });
}

// Generate secure payslip download URL
export const signPayslipDownload = async (
  storageKey: string,
  payslipId: string
): Promise<string> => {
  const file = getBucket().file(storageKey);

  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + 300 * 1000,
    responseType: "application/pdf",
    responseDisposition:
      `attachment; filename="VAAD-payslip-${payslipId}.pdf"`,
  });

  return url;
};
