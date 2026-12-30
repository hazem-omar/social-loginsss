import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { uploadAvatar } from "../../middlewares/upload.middleware.js";

import {
  getMyProfile,
  updateMyProfile,
  updateMyAvatar,
  searchUsersController,
  getUserSuggestionsController,
  updateMyPrivacy,
  getUserProfileByIdController,
} from "./user.controller.js";

import {
  updateProfileSchema,
  searchUsersSchema,
  updatePrivacySchema,
  getUserProfileSchema,
} from "./user.validation.js";

const router = Router();

router.get("/me", authentication, getMyProfile);
router.patch("/me", authentication, validate(updateProfileSchema), updateMyProfile);

// Multipart upload: authenticate first so anonymous requests never reach disk
router.patch("/me/avatar", authentication, uploadAvatar, updateMyAvatar);

router.get(
  "/search/:searchTerm",
  authentication,
  validate(searchUsersSchema, "params"),
  searchUsersController,
);
router.get("/suggestions", authentication, getUserSuggestionsController);
router.patch("/privacy", authentication, validate(updatePrivacySchema), updateMyPrivacy);
router.get(
  "/profile/:userId",
  authentication,
  validate(getUserProfileSchema, "params"),
  getUserProfileByIdController,
);

export default router;
