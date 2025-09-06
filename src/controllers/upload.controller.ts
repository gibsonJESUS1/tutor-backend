import type { Request, Response } from "express";
import { cloudinary } from "../lib/cloudinary.js";

const AVATAR_FOLDER = process.env.CLOUDINARY_FOLDER_AVATARS || "app/avatars";

/**
 * POST /api/upload/avatar
 * Requires: auth + multipart form-data with field "file"
 * Returns: { url, publicId, width, height }
 */
export async function uploadAvatar(req: Request, res: Response) {
  try {
    const auth = (req as any).authUser as
      | { sub: string; role: string }
      | undefined;
    if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
    if (!req.file) return res.status(400).json({ error: "NO_FILE" });

    // Optional: use user id as public_id (so re-uploads overwrite)
    const publicId = `${auth.sub}`;

    const result = await new Promise<{
      secure_url: string;
      public_id: string;
      width: number;
      height: number;
    }>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: AVATAR_FOLDER,
          public_id: publicId,
          overwrite: true,
          resource_type: "image",
          // Tweak to your taste: center on face, fill square, auto q/format
          transformation: [
            { width: 512, height: 512, crop: "fill", gravity: "face" },
            { fetch_format: "auto", quality: "auto" },
          ],
        },
        (err, result) => {
          if (err || !result) return reject(err ?? new Error("UPLOAD_FAILED"));
          resolve({
            secure_url: result.secure_url!,
            public_id: result.public_id!,
            width: result.width!,
            height: result.height!,
          });
        }
      );
      upload.end(req.file!.buffer);
    });

    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    });
  } catch (e: any) {
    console.error("uploadAvatar error", e);
    const code = e?.message === "ONLY_IMAGES_ALLOWED" ? 400 : 500;
    return res.status(code).json({
      error: code === 400 ? "ONLY_IMAGES_ALLOWED" : "INTERNAL",
      message: code === 400 ? "Only image files are allowed." : "Upload failed",
    });
  }
}
