import Follow from "../../DB/models/follow.model.js";
import User from "../../DB/models/user.model.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/regex.util.js";
import {
  getLocalAvatarPath,
  hasValidImageSignature,
  removeFileSafely,
} from "../../utils/upload.util.js";
import type { UpdateProfileInput } from "./user.validation.js";

export const getUserProfile = async (userId: string) => {
  const user = await User.findById(userId).select("-password -googleId");

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return user;
};

export const updateUserProfile = async (
  userId: string,
  data: UpdateProfileInput,
) => {
  // Check if username is already taken
  if (data.username) {
    const existingUser = await User.findOne({
      username: data.username,
      _id: { $ne: userId },
    });

    if (existingUser) {
      throw new AppError(409, "Username is already taken");
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: data },
    {
      new: true,
      runValidators: true,
    },
  ).select("-password -googleId");

  if (!updatedUser) {
    throw new AppError(404, "User not found");
  }

  return updatedUser;
};

export const searchUsers = async (searchTerm: string, currentUserId: string) => {
  // Escape user input so characters like ".*" are matched literally
  const pattern = escapeRegex(searchTerm);

  const users = await User.find({
    _id: { $ne: currentUserId },
    $or: [
      { username: { $regex: pattern, $options: "i" } },
      { firstName: { $regex: pattern, $options: "i" } },
      { lastName: { $regex: pattern, $options: "i" } },
    ],
  })
    .select("firstName lastName username profilePicture  isPrivate")
    .limit(20)
    .sort({ username: 1 });

  return users;
};

export const getUserSuggestions = async (currentUserId: string) => {
  // Get users already followed or requested by current user
  const followingIds = await Follow.distinct("followingId", {
    followerId: currentUserId,
  });

  // Exclude current user and existing follow relationships
  const excludedIds = [currentUserId, ...followingIds];

  const suggestions = await User.find({
    _id: { $nin: excludedIds },
  })
    .select("firstName lastName username profilePicture isPrivate")
    .limit(20)
    .sort({ createdAt: -1 });

  return suggestions;
};

export const updateUserPrivacy = async (userId: string, isPrivate: boolean) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { isPrivate } },
    {
      new: true,
      runValidators: true,
    },
  ).select("-password -googleId");

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return user;
};

export const getUserProfileById = async (
  targetUserId: string,
  currentUserId: string,
) => {
  const user = await User.findById(targetUserId).select(
    "firstName lastName username profilePicture bio isPrivate",
  );

  if (!user) {
    throw new AppError(404, "User not found");
  }

  // The user can always view their own profile.
  if (user._id.toString() === currentUserId) {
    return user;
  }

  // Public profiles are visible to everyone.
  if (!user.isPrivate) {
    return user;
  }

  // Private profiles are visible only to accepted followers.
  const isAcceptedFollower = await Follow.exists({
    followerId: currentUserId,
    followingId: targetUserId,
    status: "accepted",
  });

  if (!isAcceptedFollower) {
    throw new AppError(403, "This account is private");
  }

  return user;
};

export const updateUserAvatar = async (
  userId: string,
  file: Express.Multer.File,
  avatarUrl: string,
) => {
  // Reject files whose content is not really an image
  const isValidImage = await hasValidImageSignature(file.path, file.mimetype);

  if (!isValidImage) {
    await removeFileSafely(file.path);
    throw new AppError(400, "Uploaded file is not a valid image");
  }

  const existingUser = await User.findById(userId).select("profilePicture");

  if (!existingUser) {
    await removeFileSafely(file.path);
    throw new AppError(404, "User not found");
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { profilePicture: avatarUrl } },
    { new: true, runValidators: true },
  ).select("-password -googleId");

  if (!updatedUser) {
    await removeFileSafely(file.path);
    throw new AppError(404, "User not found");
  }

  // Remove the previous local avatar (Google photos are not local, so skipped)
  const previousAvatarPath = getLocalAvatarPath(existingUser.profilePicture ?? null);

  if (previousAvatarPath) {
    await removeFileSafely(previousAvatarPath);
  }

  return updatedUser;
};
