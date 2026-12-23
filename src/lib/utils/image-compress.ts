"use client";

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  maxBytes?: number;
}

/**
 * Compresses an image in the browser using Canvas before upload.
 * Optimized for slow Nigerian campus mobile networks and low-RAM Android devices:
 * caps dimensions to 1200px and outputs compact WebP (falling back to JPEG).
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<{ blob: Blob; ext: "webp" | "jpg"; contentType: string }> {
  const maxDimension = options.maxDimension ?? 1200;
  let quality = options.quality ?? 0.78;
  const maxBytes = options.maxBytes ?? 320 * 1024; // ~320KB target

  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files (JPG, PNG, WebP) are supported.");
  }

  const imageBitmap = await loadImageElement(file);
  const { width, height } = fitDimensions(
    imageBitmap.naturalWidth || imageBitmap.width,
    imageBitmap.naturalHeight || imageBitmap.height,
    maxDimension
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize image compressor.");
  }

  // White background prevents transparent PNGs turning black in JPEG fallback
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(imageBitmap, 0, 0, width, height);

  // Try WebP first; fallback to JPEG if browser returns PNG/null
  let contentType = "image/webp";
  let ext: "webp" | "jpg" = "webp";
  let blob = await canvasToBlob(canvas, contentType, quality);

  if (!blob || blob.type !== "image/webp") {
    contentType = "image/jpeg";
    ext = "jpg";
    blob = await canvasToBlob(canvas, contentType, quality);
  }

  // Iteratively lower quality if still above target byte size
  while (blob && blob.size > maxBytes && quality > 0.42) {
    quality = Math.max(0.4, quality - 0.12);
    const smaller = await canvasToBlob(canvas, contentType, quality);
    if (smaller && smaller.size < blob.size) {
      blob = smaller;
    } else {
      break;
    }
  }

  if (!blob) {
    throw new Error("Failed to compress image.");
  }

  return { blob, ext, contentType };
}

function fitDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDimension: number
): { width: number; height: number } {
  if (srcWidth <= maxDimension && srcHeight <= maxDimension) {
    return { width: Math.max(1, srcWidth), height: Math.max(1, srcHeight) };
  }
  const ratio = Math.min(maxDimension / srcWidth, maxDimension / srcHeight);
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image file."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
