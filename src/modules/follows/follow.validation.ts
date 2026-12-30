import { z } from "zod";

export const followUserSchema = z.object({
  followingId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
});

export const unfollowUserSchema = z.object({
  followingId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
});

export type FollowUserInput = z.infer<typeof followUserSchema>;
export type UnfollowUserInput = z.infer<typeof unfollowUserSchema>;
export const followRequestActionSchema = z.object({
  followerId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid follower ID"),
});