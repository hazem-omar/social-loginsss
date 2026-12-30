import User from "../../DB/models/user.model.js";
import Follow from "../../DB/models/follow.model.js";
import { AppError } from "../../utils/app-error.js";

export const followUser = async (followerId: string, followingId: string) => {
  // Prevent following yourself
  if (followerId === followingId) {
    throw new AppError(400, "You cannot follow yourself");
  }

  // Check if target user exists
  const targetUser = await User.findById(followingId);

  if (!targetUser) {
    throw new AppError(404, "User not found");
  }

  // Check if follow relationship already exists
  const existingFollow = await Follow.findOne({
    followerId,
    followingId,
  });

  if (existingFollow) {
    throw new AppError(
      409,
      existingFollow.status === "pending"
        ? "Follow request already sent"
        : "You are already following this user",
    );
  }

  // Public accounts are followed directly.
  // Private accounts require approval.
  const status = targetUser.isPrivate ? "pending" : "accepted";

  await Follow.create({
    followerId,
    followingId,
    status,
  });

  return {
    message:
      status === "pending"
        ? "Follow request sent successfully"
        : "User followed successfully",
    data: {
      followingId,
      status,
    },
  };
};

export const unfollowUser = async (followerId: string, followingId: string) => {
  // Prevent unfollowing yourself
  if (followerId === followingId) {
    throw new AppError(400, "Invalid follow operation");
  }

  const follow = await Follow.findOneAndDelete({
    followerId,
    followingId,
  });

  if (!follow) {
    throw new AppError(404, "Follow relationship not found");
  }

  return {
    message:
      follow.status === "pending"
        ? "Follow request cancelled successfully"
        : "User unfollowed successfully",
  };
};

export const acceptFollowRequest = async (userId: string, followerId: string) => {
  const followRequest = await Follow.findOneAndUpdate(
    {
      followerId,
      followingId: userId,
      status: "pending",
    },
    {
      $set: { status: "accepted" },
    },
    {
      new: true,
    },
  );

  if (!followRequest) {
    throw new AppError(404, "Follow request not found");
  }
};

export const rejectFollowRequest = async (userId: string, followerId: string) => {
  const followRequest = await Follow.findOneAndDelete({
    followerId,
    followingId: userId,
    status: "pending",
  });

  if (!followRequest) {
    throw new AppError(404, "Follow request not found");
  }
};

export const getPendingFollowRequests = async (userId: string) => {
  const requests = await Follow.find({
    followingId: userId,
    status: "pending",
  })
    .populate({
      path: "followerId",
      select: "firstName lastName username profilePicture bio",
    })
    .sort({ createdAt: -1 });

  return requests;
};
