import { redisClient } from "../DB/redis.connection.js";
import { hashOTP } from "./security/hash.js";
import { createHash } from "node:crypto";

const OTP_TTL_SECONDS = 5 * 60;
const MAX_OTP_ATTEMPTS = 5;

type OTPPurpose = "email-verification" | "password-reset";

const getOTPKey = (purpose: OTPPurpose, email: string): string => {
  return `otp:${purpose}:${email.toLowerCase()}`;
};

const getAttemptsKey = (purpose: OTPPurpose, email: string): string => {
  return `otp-attempts:${purpose}:${email.toLowerCase()}`;
};

export const storeOTP = async (
  purpose: OTPPurpose,
  email: string,
  otp: string,
): Promise<void> => {
  const otpKey = getOTPKey(purpose, email);
  const attemptsKey = getAttemptsKey(purpose, email);

  await redisClient.set(otpKey, hashOTP(otp), {
    EX: OTP_TTL_SECONDS,
  });

  await redisClient.del(attemptsKey);
};

export const verifyOTP = async (
  purpose: OTPPurpose,
  email: string,
  otp: string,
): Promise<"verified" | "invalid" | "expired" | "locked"> => {
  const otpKey = getOTPKey(purpose, email);
  const attemptsKey = getAttemptsKey(purpose, email);

  const storedHash = await redisClient.get(otpKey);

  if (!storedHash) {
    return "expired";
  }

  const attempts = Number((await redisClient.get(attemptsKey)) ?? 0);

  if (attempts >= MAX_OTP_ATTEMPTS) {
    await redisClient.del(otpKey);
    return "locked";
  }

  if (hashOTP(otp) !== storedHash) {
    const newAttempts = await redisClient.incr(attemptsKey);

    if (newAttempts === 1) {
      await redisClient.expire(attemptsKey, OTP_TTL_SECONDS);
    }

    if (newAttempts >= MAX_OTP_ATTEMPTS) {
      await redisClient.del(otpKey);
      return "locked";
    }

    return "invalid";
  }

  await redisClient.del(otpKey);
  await redisClient.del(attemptsKey);

  return "verified";
};

const RESEND_COOLDOWN_SECONDS = 60;

const getResendCooldownKey = (purpose: OTPPurpose, email: string): string => {
  return `otp-resend:${purpose}:${email.toLowerCase()}`;
};

export const acquireOTPResendCooldown = async (
  purpose: OTPPurpose,
  email: string,
): Promise<boolean> => {
  const result = await redisClient.set(
    getResendCooldownKey(purpose, email),
    "1",
    {
      NX: true,
      EX: RESEND_COOLDOWN_SECONDS,
    },
  );

  return result === "OK";
};

export const releaseOTPResendCooldown = async (
  purpose: OTPPurpose,
  email: string,
): Promise<void> => {
  await redisClient.del(getResendCooldownKey(purpose, email));
};

export const deleteOTP = async (
  purpose: OTPPurpose,
  email: string,
): Promise<void> => {
  await redisClient.del(getOTPKey(purpose, email));
  await redisClient.del(getAttemptsKey(purpose, email));
};

const PASSWORD_RESET_GRANT_TTL = 10 * 60;

const getPasswordResetGrantKey = (token: string): string => {
  const tokenHash = createHash("sha256").update(token).digest("hex");

  return `password-reset-grant:${tokenHash}`;
};

export const storePasswordResetGrant = async (
  token: string,
  email: string,
): Promise<void> => {
  await redisClient.set(getPasswordResetGrantKey(token), email.toLowerCase(), {
    EX: PASSWORD_RESET_GRANT_TTL,
  });
};

export const consumePasswordResetGrant = async (
  token: string,
  email: string,
): Promise<boolean> => {
  const storedEmail = await redisClient.getDel(getPasswordResetGrantKey(token));

  return storedEmail === email.toLowerCase();
};
export const getPasswordResetGrant = async (
  token: string,
): Promise<string | null> => {
  return redisClient.get(getPasswordResetGrantKey(token));
};
