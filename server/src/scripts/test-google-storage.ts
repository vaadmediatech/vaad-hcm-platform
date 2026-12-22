
import dotenv from "dotenv";

dotenv.config();

async function testGoogleStorage() {
  try {
    console.log("Checking environment variables...");

    const { googleBucket } = await import(
      "../config/google-storage.ts"
    );

    console.log("Connecting to Google Cloud Storage...");

    const [files] = await googleBucket.getFiles({
      maxResults: 1,
    });

    console.log("Google Cloud Storage connected successfully!");
    console.log("Project:", process.env.GOOGLE_CLOUD_PROJECT_ID);
    console.log("Bucket:", googleBucket.name);
    console.log("Objects found:", files.length);
  } catch (error) {
    console.error("Google Storage connection failed:", error);
    process.exitCode = 1;
  }
}

testGoogleStorage();
