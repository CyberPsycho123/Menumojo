import multer from "multer";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { configureCloudinary } from "../config/cloudinary.ts";
import { removeCreatedImages } from "../controllers/restaurantImages.ts";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const storage = new CloudinaryStorage({
  cloudinary,
  params: async () => {
    configureCloudinary();
    return {
      public_id: `menumojo/restaurant-food-staging/${randomUUID()}`,
      resource_type: "image",
    };
  },
});

const upload = multer({
  storage,
  limits: { files: 10, fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(new Error("Upload JPG, PNG, WebP, or GIF images only."));
      return;
    }
    callback(null, true);
  },
});

export const restaurantImageUpload = {
  array(fieldName: string, maxCount?: number) {
    const middleware = upload.array(fieldName, maxCount);
    return (req: Parameters<typeof middleware>[0], res: Parameters<typeof middleware>[1], next: Parameters<typeof middleware>[2]) => {
      middleware(req, res, (error?: unknown) => {
        if (error) {
          next(error);
          return;
        }

        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        res.once("close", () => {
          void removeCreatedImages(files.map((file) => file.filename).filter(Boolean));
        });
        next();
      });
    };
  },
};
