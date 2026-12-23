import path from "path";
import { Storage } from "@google-cloud/storage";
import { AppError } from "../errors/appError.ts";

/*
 * Google Cloud Storage. Configuration (server/.env):
 *   STORAGE_PROVIDER=gcs
 *   GOOGLE_CLOUD_STORAGE_BUCKET (or STORAGE_BUCKET)  bucket name
 *   GOOGLE_CLOUD_PROJECT_ID                         optional
 *   GOOGLE_APPLICATION_CREDENTIALS                  optional key file; without it the
 *                                                   default credentials of the machine
 *                                                   (e.g. a Cloud Run service account) are used
 */
// The Google bucket wins: STORAGE_BUCKET may still hold the old AWS bucket name.
const bucketName = () => process.env.GOOGLE_CLOUD_STORAGE_BUCKET || process.env.STORAGE_BUCKET;

/** True when uploads can work (cloud storage is configured). */
export const isStorageConfigured = () => process.env.STORAGE_PROVIDER === "gcs" && !!bucketName();

// Created on first use, after .env has been loaded.
let storage: Storage | null = null;

const getStorage = () => {
  if (!storage) {
    // Google's default credential lookup reads this variable; make a relative path absolute.
    const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (keyFile) process.env.GOOGLE_APPLICATION_CREDENTIALS = path.resolve(process.cwd(), keyFile);
    storage = new Storage(
      process.env.GOOGLE_CLOUD_PROJECT_ID ? { projectId: process.env.GOOGLE_CLOUD_PROJECT_ID } : {}
    );
  }
  return storage;
};

function getBucket() {
  const name = bucketName();

  if (!isStorageConfigured() || !name) {
    throw new AppError(
      "File storage is unavailable or not configured",
      503,
      "SERVICE_UNAVAILABLE"
    );
  }

  return getStorage().bucket(name);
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
  fileName: string = "document",
  /** "attachment" makes the browser download the file instead of opening it. */
  disposition: "inline" | "attachment" = "inline"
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
      `${disposition}; filename*=UTF-8''${safeFileName}`,
  });

  return url;
}

let warnedStorageUnavailable = false;

/**
 * Pictures (profile photos, company logo) are shown all over the app and kept in the
 * browser, so their links last a working day instead of 15 minutes.
 */
const AVATAR_URL_SECONDS = 12 * 60 * 60;

// Signed URL for a profile picture. Avatars are decorative, so if storage is
// unavailable or signing fails we return null instead of failing the whole
// response (e.g. an entire employee list because one row has a photo).
export async function getAvatarUrl(
  key: string | null | undefined
): Promise<string | null> {
  if (!key) return null;

  try {
    return await getPresignedUrl(key, AVATAR_URL_SECONDS);
  } catch (error) {
    if (error instanceof AppError && error.status === 503) {
      if (!warnedStorageUnavailable) {
        warnedStorageUnavailable = true;
        console.warn("File storage is not configured; avatar URLs will be null.");
      }
    } else {
      console.warn(`Could not sign avatar URL for "${key}":`, error);
    }
    return null;
  }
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
/** A 5-minute download link for a payslip PDF, saved as VAAD-<label>.pdf. */
export const signPayslipDownload = async (
  storageKey: string,
  label: string
): Promise<string> => {
  const file = getBucket().file(storageKey);

  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + 300 * 1000,
    responseType: "application/pdf",
    responseDisposition:
      `attachment; filename="VAAD-${label.replace(/[^\w.-]+/g, "-")}.pdf"`,
  });

  return url;
};

// Read a stored file into memory (used to embed the company logo in PDFs).
export async function downloadFromStorage(key: string): Promise<Buffer> {
  const [contents] = await getBucket().file(key).download();
  return contents;
}
