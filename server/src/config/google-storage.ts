import { Storage } from "@google-cloud/storage";
import path from "path";

const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
const bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET;
const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!projectId || !bucketName || !credentialsPath) {
  throw new Error("Google Cloud Storage environment variables are missing");
}

// Storage authenticates from the service-account key file itself; no separate
// google-auth-library client is needed.
const storage = new Storage({
  projectId,
  keyFilename: path.resolve(process.cwd(), credentialsPath),
});

export const googleBucket = storage.bucket(bucketName);
