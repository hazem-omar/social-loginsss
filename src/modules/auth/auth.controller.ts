import type { RequestHandler } from "express";
import type { Request, Response } from "express";

import type {
  RegisterInput,
  VerifyEmailInput,
  ResendVerificationOTPInput,
  RefreshTokenInput,
  LoginInput,
  ForgotPasswordInput,
  VerifyPasswordResetOTPInput,
  ResetPasswordInput,
} from "./auth.validation.js";
import {
  registerUser,
  verifyUserEmail,
  resendUserVerificationOTP,
  loginUser,
  refreshAuthSession,
  revokeAuthSession,
  requestPasswordResetOTP,
  verifyPasswordResetOTP,
  resetUserPassword,
} from "./auth.service.js";
import { findOrCreateGoogleUser } from "../../services/google.service.js";
import { createAuthSession } from "../../utils/session.util.js";
import type { GoogleProfileData } from "../../config/passport.config.js";
import { AppError } from "../../utils/app-error.js";
import { sendSuccess } from "../../utils/response.util.js";

// Async handlers: any thrown error is forwarded to the global error middleware.

export const register: RequestHandler = async (req, res) => {
  const result = await registerUser(req.body as RegisterInput);

  sendSuccess(
    res,
    201,
    result.emailSent
      ? "Registration successful. Verification OTP sent to your email."
      : "Account created, but verification email could not be sent. Please request a new OTP.",
    { user: result.user, emailSent: result.emailSent },
  );
};

export const login: RequestHandler = async (req, res) => {
  const result = await loginUser({
    data: req.body as LoginInput,
    userAgent: req.get("user-agent") ?? null,
    ipAddress: req.ip ?? null,
  });

  sendSuccess(res, 200, "Login successful", {
    user: result.user,
    tokens: result.tokens,
  });
};

export const refreshToken: RequestHandler = async (req, res) => {
  const { refreshToken } = req.body as RefreshTokenInput;

  const tokens = await refreshAuthSession(refreshToken);

  sendSuccess(res, 200, "Tokens refreshed successfully", { tokens });
};

export const verifyEmail: RequestHandler = async (req, res) => {
  await verifyUserEmail(req.body as VerifyEmailInput);

  sendSuccess(res, 200, "Email verified successfully");
};

export const resendVerificationOTP: RequestHandler = async (req, res) => {
  await resendUserVerificationOTP(req.body as ResendVerificationOTPInput);

  sendSuccess(res, 200, "A new verification OTP has been sent to your email");
};

export const logout: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  await revokeAuthSession(req.user.userId, req.user.sessionId);

  sendSuccess(res, 200, "Logged out successfully");
};

export const forgotPassword: RequestHandler = async (req, res) => {
  await requestPasswordResetOTP(req.body as ForgotPasswordInput);

  // Same response whether or not the account exists, to avoid revealing users.
  sendSuccess(
    res,
    200,
    "If an eligible account exists, a password reset OTP has been sent.",
  );
};

export const verifyPasswordReset: RequestHandler = async (req, res) => {
  const { resetToken } = await verifyPasswordResetOTP(
    req.body as VerifyPasswordResetOTPInput,
  );

  sendSuccess(res, 200, "OTP verified successfully", { resetToken });
};

export const resetPassword: RequestHandler = async (req, res) => {
  await resetUserPassword(req.body as ResetPasswordInput);

  sendSuccess(res, 200, "Password reset successfully");
};

export const googleLogin = async (
  req: Request,
  res: Response,
  googleProfile: GoogleProfileData,
): Promise<void> => {
  const user = await findOrCreateGoogleUser(googleProfile);

  const tokens = await createAuthSession({
    userId: user._id,
    userAgent: req.get("user-agent") ?? null,
    ipAddress: req.ip ?? null,
  });

  sendSuccess(res, 200, "Google login successful", {
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture,
      isVerified: user.isVerified,
    },
    tokens,
  });
};
