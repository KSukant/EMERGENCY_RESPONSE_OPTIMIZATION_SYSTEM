const LIMIT = 5 * 1024 * 1024;

/** A small copy of the picture as text, or null if it is not an image we accept. */
export async function shrinkImage(file: File, side = 800): Promise<string | null> {
  if (!file.type.startsWith('image/') || file.size > LIMIT) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return null;
  }
}
