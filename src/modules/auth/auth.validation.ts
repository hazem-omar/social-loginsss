import { z } from "zod";

// Registration Validation
export const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(50),

  lastName: z.string().trim().min(2).max(50),

  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(
      /^[a-z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores",
    ),

  email: z.string().trim().toLowerCase().pipe(z.email()),

  password: z.string().min(8).max(128),
});

// Login Validation
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),

  password: z.string().min(1),
});

// Refresh Token Validation
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

// Infer TypeScript types from Zod schemas
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;


export const verifyEmailSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  otp: z
    .string()
    .length(6)
    .regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const resendVerificationOTPSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});

export type ResendVerificationOTPInput = z.infer<
  typeof resendVerificationOTPSchema
  >;

  export const forgotPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email()),
  });

  export const verifyPasswordResetOTPSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email()),
    otp: z
      .string()
      .length(6)
      .regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
  });

 export const resetPasswordSchema = z.object({
   email: z.string().trim().toLowerCase().pipe(z.email()),
   resetToken: z.string().min(1),
   newPassword: z.string().min(8).max(128),
 });

  export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

  export type VerifyPasswordResetOTPInput = z.infer<
    typeof verifyPasswordResetOTPSchema
  >;

  export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

