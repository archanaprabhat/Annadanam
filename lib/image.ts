"use client";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_WIDTH = 1600;

export type CompressedPhoto = {
  blob: Blob;
  previewUrl: string;
  fileName: string;
};

/**
 * Browser-side photo preparation. It accepts a normal image file, draws it at
 * no more than 1600 px wide, and re-encodes it as JPEG. This keeps uploads
 * small on a phone connection and matches the 5 MB bucket limit.
 */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith("image/")) {
    throw new Error("invalid-type");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("too-large");
  }

  const bitmap = await createImageBitmap(file).catch(async () => {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  const sourceWidth = "width" in bitmap ? bitmap.width : 0;
  const sourceHeight = "height" in bitmap ? bitmap.height : 0;
  const scale = Math.min(1, MAX_WIDTH / Math.max(1, sourceWidth));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas-unavailable");
  context.drawImage(bitmap, 0, 0, width, height);
  if ("close" in bitmap) bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82),
  );
  if (!blob) throw new Error("encode-failed");

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    fileName: `photo-${Date.now()}.jpg`,
  };
}
