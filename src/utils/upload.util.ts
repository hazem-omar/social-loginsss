import { open, unlink } from "node:fs/promises";
import path from "node:path";
import { AVATAR_DIR, AVATAR_URL_PREFIX } from "../config/upload.config.js";


export const hasValidImageSignature = async (
  filePath: string,
  mimeType: string,
): Promise<boolean> => {
  const handle = await open(filePath, "r");

  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);

    switch (mimeType) {
      case "image/jpeg":
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      case "image/png":
        return buffer.subarray(0, 8).equals(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        );
      case "image/webp":
        return (
          buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
          buffer.subarray(8, 12).toString("ascii") === "WEBP"
        );
      default:
        return false;
    }
  } finally {
    await handle.close();
  }
};

/** Deletes a file, ignoring "already gone" errors. */
export const removeFileSafely = async (filePath: string): Promise<void> => {
  try {
    await unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to remove file:", filePath, error);
    }
  }
};

/**
 * Returns the local avatar file path for a stored profile picture URL,
 * or null if the URL does not point to a file we uploaded
 * (for example a Google profile photo).
 */
export const getLocalAvatarPath = (profilePictureUrl: string | null): string | null => {
  if (!profilePictureUrl) return null;

  try {
    const { pathname } = new URL(profilePictureUrl);

    if (!pathname.startsWith(AVATAR_URL_PREFIX)) return null;

    // basename prevents any path traversal
    return path.join(AVATAR_DIR, path.basename(pathname));
  } catch {
    return null;
  }
};
