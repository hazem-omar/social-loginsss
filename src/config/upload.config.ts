import { mkdirSync } from "node:fs";
import path from "node:path";

// Root folder for all local uploads (git-ignored, see .gitignore)
export const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
export const AVATAR_DIR = path.join(UPLOADS_DIR, "avatars");

// Public URL prefix that maps to AVATAR_DIR (see app.ts)
export const AVATAR_URL_PREFIX = "/uploads/avatars/";

export const AVATAR_MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_AVATAR_MIME_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
} as const;

mkdirSync(AVATAR_DIR, { recursive: true });
