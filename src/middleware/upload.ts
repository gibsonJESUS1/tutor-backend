import multer from "multer";
import type { Request } from "express";

const storage = multer.memoryStorage();

function imageFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void
) {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("ONLY_IMAGES_ALLOWED"), false);
}

export const avatarUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
}).single("file"); // expecting field name "file"
