import type { Request, Response } from "express";
import { getAuthUserId, getStringParam } from "../../utils/request.util.js";
import { sendSuccess } from "../../utils/response.util.js";
import { AppError } from "../../utils/app-error.js";
import { AVATAR_URL_PREFIX } from "../../config/upload.config.js";
import {
  getUserProfile,
  updateUserProfile,
  searchUsers,
  getUserSuggestions,
  updateUserPrivacy,
  getUserProfileById,
  updateUserAvatar,
} from "./user.service.js";
import type { UpdateProfileInput, UpdatePrivacyInput } from "./user.validation.js";

export const getMyProfile = async (req: Request, res: Response): Promise<void> => {
  const user = await getUserProfile(getAuthUserId(req));

  sendSuccess(res, 200, "Profile retrieved successfully", user);
};

export const updateMyProfile = async (req: Request, res: Response): Promise<void> => {
  const user = await updateUserProfile(
    getAuthUserId(req),
    req.body as UpdateProfileInput,
  );

  sendSuccess(res, 200, "Profile updated successfully", user);
};

export const searchUsersController = async (req: Request, res: Response): Promise<void> => {
  const currentUserId = getAuthUserId(req);
  const searchTerm = getStringParam(req.params.searchTerm, "Search term");

  const users = await searchUsers(searchTerm, currentUserId);

  sendSuccess(res, 200, "Users retrieved successfully", users);
};

export const getUserSuggestionsController = async (req: Request, res: Response): Promise<void> => {
  const suggestions = await getUserSuggestions(getAuthUserId(req));

  sendSuccess(res, 200, "User suggestions retrieved successfully", suggestions);
};

export const updateMyPrivacy = async (req: Request, res: Response): Promise<void> => {
  const { isPrivate } = req.body as UpdatePrivacyInput;

  const user = await updateUserPrivacy(getAuthUserId(req), isPrivate);

  sendSuccess(res, 200, "Privacy settings updated successfully", user);
};

export const getUserProfileByIdController = async (req: Request, res: Response): Promise<void> => {
  const currentUserId = getAuthUserId(req);
  const targetUserId = getStringParam(req.params.userId, "User ID");

  const user = await getUserProfileById(targetUserId, currentUserId);

  sendSuccess(res, 200, "User profile retrieved successfully", user);
};

export const updateMyAvatar = async (req: Request, res: Response): Promise<void> => {
  const userId = getAuthUserId(req);

  if (!req.file) {
    throw new AppError(400, "Avatar image is required");
  }

  const avatarUrl = `${req.protocol}://${req.get("host")}${AVATAR_URL_PREFIX}${req.file.filename}`;

  const user = await updateUserAvatar(userId, req.file, avatarUrl);

  sendSuccess(res, 200, "Avatar updated successfully", user);
};
