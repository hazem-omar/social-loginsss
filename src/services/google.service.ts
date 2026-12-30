import { randomBytes } from "node:crypto";
import User from "../DB/models/user.model.js";
import { AppError } from "../utils/app-error.js";
import type { GoogleProfileData } from "../config/passport.config.js";

export const findOrCreateGoogleUser = async (profile: GoogleProfileData) => {
  // 1. Make sure Google verified the email
  if (!profile.emailVerified) {
    throw new AppError(403, "Google email is not verified");
  }

  // 2. Check if this Google account already exists
  const googleUser = await User.findOne({
    googleId: profile.googleId,
  });

  if (googleUser) {
    return googleUser;
  }

  // 3. Check if an account with this email already exists
  const existingUser = await User.findOne({
    email: profile.email,
  });

  if (existingUser) {
    // Prevent linking a different Google account
    if (existingUser.googleId && existingUser.googleId !== profile.googleId) {
      throw new AppError(409, "This email is linked to another Google account");
    }

    // Link Google account to existing user
    existingUser.googleId = profile.googleId;
    existingUser.isVerified = true;

    if (!existingUser.profilePicture && profile.profilePicture) {
      existingUser.profilePicture = profile.profilePicture;
    }

    await existingUser.save();

    return existingUser;
  }

  // 4. Generate a unique username for the new user
  const emailUsername = profile.email
    .split("@")[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);

  const baseUsername =
    emailUsername && emailUsername.length >= 3 ? emailUsername : "user";

  let username = "";

  do {
    const randomSuffix = randomBytes(3).toString("hex");
    username = `${baseUsername}_${randomSuffix}`;
  } while (await User.exists({ username }));

  // 5. Create a new user
  const newUser = await User.create({
    firstName: profile.firstName,
    lastName: profile.lastName,
    username,
    email: profile.email,
    googleId: profile.googleId,
    profilePicture: profile.profilePicture ?? null,
    isVerified: true,
  });

  return newUser;
};
