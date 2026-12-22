
import dotenv from "dotenv";

dotenv.config();

async function testUpload() {
  try {
    const { googleBucket } = await import(
      "../config/google-storage.ts"
    );

    const fileName = `test/vaad-hr-test-${Date.now()}.txt`;

    const file = googleBucket.file(fileName);

    const content = `
VAAD HR GOOGLE CLOUD STORAGE TEST

Project: vaad-hr-test-518510
Bucket: vaad-hr-test-files
Status: Upload successful
    `;

    await file.save(content, {
      resumable: false,
      metadata: {
        contentType: "text/plain",
      },
    });

    console.log("File uploaded successfully!");
    console.log("Bucket:", googleBucket.name);
    console.log("File path:", fileName);

  } catch (error) {
    console.error("Upload failed:", error);
    process.exitCode = 1;
  }
}

testUpload();
