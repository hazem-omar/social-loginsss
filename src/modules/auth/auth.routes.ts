import { Router } from "express";

import { validate } from "../../middlewares/validation.middleware.js";

import {
  register,
  login,
  refreshToken,
  verifyEmail,
  resendVerificationOTP,
  logout,
  forgotPassword,
  verifyPasswordReset,
  resetPassword,
  googleLogin,
} from "./auth.controller.js";

import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  verifyEmailSchema,
  resendVerificationOTPSchema,
  forgotPasswordSchema,
  verifyPasswordResetOTPSchema,
  resetPasswordSchema,
} from "./auth.validation.js";

import { authentication } from "../../middlewares/authentication.middleware.js";
import passport from "../../config/passport.config.js";
import type { GoogleProfileData } from "../../config/passport.config.js";
import { AppError } from "../../utils/app-error.js";
const router = Router();

router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);

router.post("/refresh", validate(refreshTokenSchema), refreshToken);
  
router.post("/verify-email", validate(verifyEmailSchema), verifyEmail);
router.post("/resend-verification-otp", validate(resendVerificationOTPSchema), resendVerificationOTP);
router.post("/logout", authentication, logout);
router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);

router.post(
  "/verify-password-reset",
  validate(verifyPasswordResetOTPSchema),
  verifyPasswordReset,
);

router.post("/reset-password", validate(resetPasswordSchema), resetPassword);

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);
router.get("/google/callback", (req, res, next) => {
  passport.authenticate(
    "google",
    { session: false },
    (error: unknown, profile: Express.User | false | null) => {
      if (error || !profile) {
        next(new AppError(401, "Google authentication failed"));
        return;
      }

      googleLogin(req, res, profile as unknown as GoogleProfileData).catch(next);
    },
  )(req, res, next);
});

router.get("/google/failure", (_req, _res, next) => {
  next(new AppError(401, "Google authentication failed"));
});

export default router;
