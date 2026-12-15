import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type express from "express";
import type { FoodImageInput, FoodInput } from "./restaurantShared.ts";
import { configureCloudinary } from "../config/cloudinary.ts";

const legacyUploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../uploads/restaurant-food");
const permanentPublicIdPrefix = "menumojo/restaurant-food/";
const managedPublicIdPattern = /^menumojo\/restaurant-food\/[a-f0-9-]{36}$/i;
const stagingPublicIdPattern = /^menumojo\/restaurant-food-staging\/[a-f0-9-]{36}$/i;
const imageExtensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

type ImageDraft = { src?: string; alt: string; uploadIndex?: number; publicId?: string };

export function restaurantRequestBody(req: express.Request): Record<string, unknown> {
  const requestBody = (req.body ?? {}) as Record<string, unknown>;
  if (typeof requestBody.details !== "string") return requestBody;
  try {
    return JSON.parse(requestBody.details) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function attachUploadedImages(
  body: Record<string, unknown>,
  files: Express.Multer.File[],
): Promise<{ body: Record<string, unknown>; createdPaths: string[] } | null> {
  const food = body.food;
  if (!food || typeof food !== "object") {
    await removeCreatedImages(files.map((file) => file.filename));
    return null;
  }
  const foodDraft = food as Record<string, unknown>;
  if (!Array.isArray(foodDraft.images)) {
    await removeCreatedImages(files.map((file) => file.filename));
    return null;
  }

  const images = foodDraft.images as ImageDraft[];
  const usedUploads = new Set<number>();
  const createdPublicIds: string[] = [];
  const stagingPublicIds = files.map((file) => file.filename).filter(Boolean);
  const discardStagedUploads = async (): Promise<void> => removeCreatedImages(stagingPublicIds);

  if (images.some((image) => !image || typeof image !== "object" || typeof image.alt !== "string")) {
    await discardStagedUploads();
    return null;
  }
  for (const image of images) {
    if (Number.isInteger(image.uploadIndex)) {
      const index = image.uploadIndex as number;
      if (index < 0 || index >= files.length || usedUploads.has(index) || !imageExtensions[files[index]?.mimetype]) {
        await discardStagedUploads();
        return null;
      }
      usedUploads.add(index);
    } else if (typeof image.src !== "string" || !image.src.trim()) {
      await discardStagedUploads();
      return null;
    } else if (image.publicId && !managedPublicIdPattern.test(image.publicId)) {
      await discardStagedUploads();
      return null;
    }
  }
  if (usedUploads.size !== files.length) {
    await discardStagedUploads();
    return null;
  }

  try {
    const cloudinary = configureCloudinary();
    const resolvedImages: FoodImageInput[] = [];
    for (const image of images) {
      if (Number.isInteger(image.uploadIndex)) {
        const index = image.uploadIndex as number;
        const file = files[index];
        const publicId = `${permanentPublicIdPrefix}${randomUUID()}`;
        const uploadedAsset = await cloudinary.uploader.rename(file.filename, publicId, { invalidate: true, resource_type: "image" });
        createdPublicIds.push(uploadedAsset.public_id);
        resolvedImages.push({ src: uploadedAsset.secure_url, alt: image.alt, publicId: uploadedAsset.public_id });
      } else {
        resolvedImages.push({
          src: image.src!.trim(),
          alt: image.alt,
          ...(image.publicId ? { publicId: image.publicId } : {}),
        });
      }
    }
    return { body: { ...body, food: { ...foodDraft, images: resolvedImages } }, createdPaths: createdPublicIds };
  } catch (error) {
    await Promise.all([removeCreatedImages(createdPublicIds), discardStagedUploads()]);
    throw error;
  }
}

export async function removeCreatedImages(publicIds: string[]): Promise<void> {
  const cloudinary = configureCloudinary();
  await Promise.all(publicIds
    .filter((publicId) => stagingPublicIdPattern.test(publicId) || managedPublicIdPattern.test(publicId))
    .map(async (publicId) => {
      try {
        await cloudinary.uploader.destroy(publicId, { invalidate: true, resource_type: "image" });
      } catch (error) {
        console.error("Cloudinary image cleanup failed:", error);
      }
    }));
}

export async function removeStoredImages(images: FoodInput["images"]): Promise<void> {
  const cloudinary = configureCloudinary();
  await Promise.all(images.map(async ({ src, publicId }) => {
    if (publicId && managedPublicIdPattern.test(publicId)) {
      try {
        await cloudinary.uploader.destroy(publicId, { invalidate: true, resource_type: "image" });
      } catch (error) {
        console.error("Cloudinary image cleanup failed:", error);
      }
      return;
    }
    const storedPrefix = "/uploads/restaurant-food/";
    if (!src.startsWith(storedPrefix)) return;
    const filename = path.basename(src);
    await rm(path.join(legacyUploadDirectory, filename), { force: true });
  }));
}
