import { z } from "zod";

export const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50).optional(),
    lastName: z.string().trim().min(2).max(50).optional(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(30)
      .regex(
        /^[a-z0-9_]+$/,
        "Username can only contain letters, numbers, and underscores",
      )
      .optional(),
    bio: z.string().trim().max(250).optional(),
    profilePicture: z.string().url().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
export const searchUsersSchema = z.object({
  searchTerm: z
    .string()
    .trim()
    .min(2, "Search term must be at least 2 characters")
    .max(30, "Search term cannot exceed 30 characters"),
});
export const updatePrivacySchema = z
  .object({
    isPrivate: z.boolean(),
  })
    .strict();
export const getUserProfileSchema = z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
  });
export type UpdatePrivacyInput = z.infer<typeof updatePrivacySchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SearchUsersInput = z.infer<typeof searchUsersSchema>;
