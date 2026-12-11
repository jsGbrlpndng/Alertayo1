/**
 * Client-side HTML5 Canvas photo compressor enforcing the Build Contract limit:
 * Photos <= 300 KB JPEG before IndexedDB or API submission (AC-01 / AC-02).
 */
export async function compressPhotoToLimit(
  file: File,
  maxBytes = 300 * 1024,
): Promise<{ dataUrl: string; sizeKb: number }> {
  const imageBitmap = await createImageBitmap(file);
  const maxDimension = 1280;
  let { width, height } = imageBitmap;

  if (width > maxDimension || height > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(imageBitmap, 0, 0, width, height);

  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let byteLength = Math.round((dataUrl.length * 3) / 4);

  while (byteLength > maxBytes && quality > 0.25) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    byteLength = Math.round((dataUrl.length * 3) / 4);
  }

  imageBitmap.close();
  return {
    dataUrl,
    sizeKb: Math.max(1, Math.round(byteLength / 1024)),
  };
}
