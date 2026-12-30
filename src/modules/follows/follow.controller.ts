import type { Request, Response } from "express";
import {
  followUser,
  unfollowUser,
  acceptFollowRequest,
  rejectFollowRequest,
  getPendingFollowRequests,
} from "./follow.service.js";
import { getAuthUserId, getStringParam } from "../../utils/request.util.js";
import { sendSuccess } from "../../utils/response.util.js";
import type { FollowUserInput } from "./follow.validation.js";

export const follow = async (req: Request, res: Response): Promise<void> => {
  const { followingId } = req.body as FollowUserInput;

  const result = await followUser(getAuthUserId(req), followingId);

  sendSuccess(res, 201, result.message, result.data);
};

export const unfollow = async (req: Request, res: Response): Promise<void> => {
  const followerId = getAuthUserId(req);
  const followingId = getStringParam(req.params.followingId, "Following user ID");

  const result = await unfollowUser(followerId, followingId);

  sendSuccess(res, 200, result.message);
};

export const acceptRequest = async (req: Request, res: Response): Promise<void> => {
  const userId = getAuthUserId(req);
  const followerId = getStringParam(req.params.followerId, "Follower ID");

  await acceptFollowRequest(userId, followerId);

  sendSuccess(res, 200, "Follow request accepted successfully");
};

export const rejectRequest = async (req: Request, res: Response): Promise<void> => {
  const userId = getAuthUserId(req);
  const followerId = getStringParam(req.params.followerId, "Follower ID");

  await rejectFollowRequest(userId, followerId);

  sendSuccess(res, 200, "Follow request rejected successfully");
};

export const getMyFollowRequests = async (req: Request, res: Response): Promise<void> => {
  const requests = await getPendingFollowRequests(getAuthUserId(req));

  sendSuccess(res, 200, "Follow requests retrieved successfully", requests);
};
