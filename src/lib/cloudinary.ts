/**
 * Cloudinary utilities
 * All uploads auto-converted to WebP, resized, and stripped of metadata.
 * This keeps storage lean on the free tier (25 GB).
 */

import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

export type UploadResult = {
  url: string;
  publicId: string;
  width: number;
  height: number;
};

/**
 * Upload a product image.
 * - Auto-converts to WebP (50-70% smaller than JPEG)
 * - Crops to 800×800 with smart focus
 * - Strips EXIF metadata
 */
export async function uploadProductImage(
  fileBuffer: Buffer,
  folder = "shopos/products"
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        format: "webp",
        transformation: [
          { width: 800, height: 800, crop: "fill", gravity: "auto", quality: "auto:good" },
          { strip_profile: true },
        ],
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(fileBuffer);
  });
}

/**
 * Upload a category or logo image.
 * - Smaller dimensions, higher compression
 */
export async function uploadBrandImage(
  fileBuffer: Buffer,
  folder = "shopos/brand"
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        format: "webp",
        transformation: [
          { width: 400, height: 400, crop: "fit", quality: "auto:eco" },
          { strip_profile: true },
        ],
      },
      (error, result) => {
        if (error || !result) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(fileBuffer);
  });
}

/**
 * Upload a hero video.
 * - Cloudinary auto-converts to optimal format
 * - Limited to 100MB for hero videos
 */
export async function uploadHeroVideo(
  fileBuffer: Buffer,
  folder = "shopos/hero"
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "video",
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width || 0,
          height: result.height || 0,
        });
      }
    );
    stream.end(fileBuffer);
  });
}

/**
 * Delete an image from Cloudinary by public_id.
 * Call this when admin replaces or deletes a product/logo.
 */
export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId);
}

/**
 * Generate a thumbnail URL from an existing Cloudinary URL.
 * No new upload needed — just URL transformation.
 */
export function getThumbnailUrl(url: string, width = 200): string {
  if (!url.includes("cloudinary.com")) return url;
  return url.replace("/upload/", `/upload/w_${width},q_auto,f_webp/`);
}

export { cloudinary };
