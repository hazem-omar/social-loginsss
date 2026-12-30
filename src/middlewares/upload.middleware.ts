import multer from "multer";
import { randomBytes } from "node:crypto";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  AVATAR_DIR,
  AVATAR_MAX_SIZE_BYTES,
} from "../config/upload.config.js";
import { AppError } from "../utils/app-error.js";

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, AVATAR_DIR);
  },
  filename: (_req, file, cb) => {
    // Random names avoid collisions and never reuse the client's file name
    const extension =
      ALLOWED_AVATAR_MIME_TYPES[
        file.mimetype as keyof typeof ALLOWED_AVATAR_MIME_TYPES
      ];

    cb(null, `${randomBytes(16).toString("hex")}${extension}`);
  },
});

const avatarFileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  if (!Object.hasOwn(ALLOWED_AVATAR_MIME_TYPES, file.mimetype)) {
    cb(new AppError(400, "Avatar must be a JPEG, PNG, or WEBP image"));
    return;
  }

  cb(null, true);
};

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: AVATAR_MAX_SIZE_BYTES,
    files: 1,
  },
});

/** Accepts one image in the "avatar" form field. */
export const uploadAvatar = avatarUpload.single("avatar");
