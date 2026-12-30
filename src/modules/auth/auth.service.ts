import User from "../../DB/models/user.model.js";
import type {
  RegisterInput,
  ResendVerificationOTPInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  VerifyPasswordResetOTPInput,
} from "./auth.validation.js";

import { generateOTP } from "../../utils/email/createOtp.js";
import { sendEmail } from "../../utils/email/sendEmail.js";
import { getOTPEmailTemplate } from "../../utils/email/emailTemplate.js";
import {
  storeOTP,
  acquireOTPResendCooldown,
  releaseOTPResendCooldown,
  deleteOTP,
  verifyOTP,
  storePasswordResetGrant,
  getPasswordResetGrant,
  consumePasswordResetGrant,
} from "../../utils/redis.services.js";

import bcrypt from "bcrypt";

import { createAuthSession } from "../../utils/session.util.js";

import Session from "../../DB/models/session.model.js";

import {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpirationDate,
} from "../../utils/token.util.js";
import { randomBytes } from "node:crypto";
import { AppError } from "../../utils/app-error.js";

export const registerUser = async (data: RegisterInput) => {
  // Check if email or username already exists
  const existingUser = await User.findOne({
    $or: [{ email: data.email }, { username: data.username }],
  });

  if (existingUser) {
    if (existingUser.email === data.email) {
      throw new AppError(409, "Email already exists");
    }

    throw new AppError(409, "Username already exists");
  }

  // Create user
  const user = await User.create(data);

  // Generate and send verification OTP
  let emailSent = false;

  try {
    const otp = generateOTP();

    await storeOTP("email-verification", user.email, otp);

    await sendEmail(
      user.email,
      "Verify Your Social App Account",
      getOTPEmailTemplate(otp, "email-verification"),
    );

    emailSent = true;
  } catch (error) {
    // Registration already succeeded; the user can request a new OTP later.
    console.error("Verification email failed:", error);
  }

  return {
    emailSent,
    user: {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,
      isVerified: user.isVerified,
      isPrivate: user.isPrivate,
    },
  };
};

export const verifyUserEmail = async (data: VerifyEmailInput) => {
  const user = await User.findOne({ email: data.email });

  if (!user) {
    throw new AppError(404, "User not found");
  }

  if (user.isVerified) {
    throw new AppError(400, "Email is already verified");
  }

  const verificationResult = await verifyOTP(
    "email-verification",
    data.email,
    data.otp,
  );

  if (verificationResult === "expired") {
    throw new AppError(400, "OTP has expired. Please request a new one.");
  }

  if (verificationResult === "locked") {
    throw new AppError(
      429,
      "Too many incorrect attempts. Please request a new OTP.",
    );
  }

  if (verificationResult === "invalid") {
    throw new AppError(400, "Invalid OTP");
  }

  user.isVerified = true;
  await user.save();
};

export const resendUserVerificationOTP = async (
  data: ResendVerificationOTPInput,
) => {
  const user = await User.findOne({ email: data.email });

  if (!user) {
    throw new AppError(404, "User not found");
  }

  if (user.isVerified) {
    throw new AppError(400, "Email is already verified");
  }

  const cooldownAcquired = await acquireOTPResendCooldown(
    "email-verification",
    data.email,
  );

  if (!cooldownAcquired) {
    throw new AppError(
      429,
      "Please wait 60 seconds before requesting another OTP",
    );
  }

  const otp = generateOTP();

  try {
    await storeOTP("email-verification", data.email, otp);

    await sendEmail(
      data.email,
      "Verify Your Social App Account",
      getOTPEmailTemplate(otp, "email-verification"),
    );
  } catch (error) {
    await deleteOTP("email-verification", data.email);
    await releaseOTPResendCooldown("email-verification", data.email);

    throw error;
  }
};

interface LoginServiceInput {
  data: LoginInput;
  userAgent?: string | null;
  ipAddress?: string | null;
}

export const loginUser = async ({
  data,
  userAgent,
  ipAddress,
}: LoginServiceInput) => {
  // 1. Find user and include password
  const user = await User.findOne({
    email: data.email,
  }).select("+password");

  // 2. Check user existence and password
  if (!user || !user.password) {
    throw new AppError(401, "Invalid email or password");
  }

  // 3. Compare password
  const isPasswordValid = await bcrypt.compare(data.password, user.password);

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  // 4. Check email verification
  if (!user.isVerified) {
    throw new AppError(403, "Please verify your email before logging in");
  }

  // 5. Create session and generate tokens
  const tokens = await createAuthSession({
    userId: user._id,
    userAgent: userAgent ?? null,
    ipAddress: ipAddress ?? null,
  });

  // 6. Return user data and tokens
  return {
    user: {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture,
      isVerified: user.isVerified,
      isPrivate: user.isPrivate,
    },
    tokens,
  };
};

export const refreshAuthSession = async (refreshToken: string) => {
  // 1. Verify the refresh token
  let payload;

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  // 2. Generate new tokens
  const accessPayload = {
    userId: payload.userId,
    sessionId: payload.sessionId,
    tokenType: "access" as const,
  };

  const refreshPayload = {
    userId: payload.userId,
    sessionId: payload.sessionId,
    tokenType: "refresh" as const,
  };

  const newAccessToken = generateAccessToken(accessPayload);
  const newRefreshToken = generateRefreshToken(refreshPayload);

  // 3. Atomically rotate the refresh token
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: payload.sessionId,
      userId: payload.userId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: getRefreshTokenExpirationDate(),
      },
    },
    {
      new: true,
    },
  );

  // 4. Reject if the session is invalid or revoked
  if (!updatedSession) {
    throw new AppError(401, "Session is invalid or has been revoked");
  }

  // 5. Return the new tokens
  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

export const revokeAuthSession = async (userId: string, sessionId: string) => {
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      new: true,
    },
  );

  if (!session) {
    throw new AppError(404, "Session not found or already revoked");
  }
};

export const requestPasswordResetOTP = async (data: ForgotPasswordInput) => {
  // 1. Find user
  const user = await User.findOne({
    email: data.email,
  });

  // 2. Avoid revealing whether an account exists:
  //    the controller always returns the same generic response.
  if (!user || !user.password || !user.isVerified) {
    return;
  }

  // 3. Check resend cooldown
  const canSendOTP = await acquireOTPResendCooldown("password-reset", data.email);

  if (!canSendOTP) {
    return;
  }

  try {
    // 4. Generate OTP
    const otp = generateOTP();

    // 5. Store OTP in Redis
    await storeOTP("password-reset", data.email, otp);

    // 6. Send OTP email
    await sendEmail(
      data.email,
      "Password Reset OTP",
      getOTPEmailTemplate(otp, "password-reset"),
    );
  } catch (error) {
    // Cleanup if sending fails
    await deleteOTP("password-reset", data.email);
    await releaseOTPResendCooldown("password-reset", data.email);

    throw error;
  }
};

export const verifyPasswordResetOTP = async (
  data: VerifyPasswordResetOTPInput,
) => {
  // 1. Find eligible user
  const user = await User.findOne({
    email: data.email,
  });

  if (!user || !user.password || !user.isVerified) {
    throw new AppError(400, "Invalid or expired OTP");
  }

  // 2. Verify OTP
  const otpResult = await verifyOTP("password-reset", data.email, data.otp);

  if (otpResult !== "verified") {
    throw new AppError(
      otpResult === "locked" ? 429 : 400,
      "Invalid or expired OTP",
    );
  }

  // 3. Generate a secure reset token
  const resetToken = randomBytes(32).toString("hex");

  // 4. Store its hash in Redis
  await storePasswordResetGrant(resetToken, data.email);

  // 5. Return reset token
  return { resetToken };
};

export const resetUserPassword = async (data: ResetPasswordInput) => {
  // 1. Validate reset token
  const grantEmail = await getPasswordResetGrant(data.resetToken);

  if (!grantEmail || grantEmail !== data.email) {
    throw new AppError(400, "Invalid or expired password reset token");
  }

  const consumed = await consumePasswordResetGrant(data.resetToken, data.email);

  if (!consumed) {
    throw new AppError(400, "Invalid or expired password reset token");
  }

  // 2. Update password
  const user = await User.findOne({ email: data.email });

  if (!user) {
    throw new AppError(404, "User not found");
  }

  user.password = data.newPassword;

  // Mongoose pre-save hook hashes the new password
  await user.save();
};
