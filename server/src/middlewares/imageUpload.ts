import multer from "multer";

/** In-memory upload for small images such as logos: one file, 2 MB at most. */
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

export default imageUpload;
