import { Router } from "express";
import multer from "multer";
import { cloudinary } from "../lib/cloudinary.js";
import streamifier from "streamifier";
import { requireAuth } from "../middleware/auth.js";
import { prisma } from "../lib/db.js";

const r = Router();

// Keep file in memory; we stream it to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpe?g|png|webp|gif)$/i.test(file.mimetype)) cb(null, true);
    else cb(new Error("INVALID_FILE_TYPE"));
  },
});

r.post(
  "/avatar",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: "NO_FILE" });

      const publicId = `user_${(req as any).authUser.sub}`;

      const url: string = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "brightpath/avatars",
            public_id: publicId,
            overwrite: true,
            transformation: [
              { width: 512, height: 512, crop: "fill", gravity: "face" },
            ],
          },
          (err, result) => {
            if (err || !result?.secure_url)
              return reject(err ?? new Error("UPLOAD_FAILED"));
            resolve(result.secure_url);
          }
        );

        streamifier.createReadStream(file.buffer).pipe(uploadStream);
      });

      await prisma.user.update({
        where: { id: (req as any).authUser.sub },
        data: { photoUrl: url },
      });

      res.json({ url });
    } catch (e) {
      next(e);
    }
  }
);

export default r;
