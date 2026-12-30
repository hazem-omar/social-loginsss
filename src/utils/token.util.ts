import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.config.js";
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
} from "../modules/auth/auth.types.js";
import { createHash } from "node:crypto";

export const generateAccessToken = (payload: AccessTokenPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as NonNullable<
      SignOptions["expiresIn"]
    >,
  };

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
};

export const generateRefreshToken = (payload: RefreshTokenPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as NonNullable<
      SignOptions["expiresIn"]
    >,
  };

  return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
};

export const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};


export const getRefreshTokenExpirationDate = (): Date => {
  const duration = env.JWT_REFRESH_EXPIRES_IN;

  const match = duration.match(/^(\d+)([smhd])$/);

  if (!match) {
    throw new Error(
      "Invalid JWT_REFRESH_EXPIRES_IN format. Use s, m, h, or d.",
    );
  }

  const value = Number(match[1]);
  const unit = match[2]!;

  const unitInMilliseconds: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const milliseconds = value * unitInMilliseconds[unit]!;

  return new Date(Date.now() + milliseconds);
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);

  if (
    typeof decoded === "string" ||
    decoded.tokenType !== "refresh" ||
    typeof decoded.userId !== "string" ||
    typeof decoded.sessionId !== "string"
  ) {
    throw new Error("Invalid refresh token payload");
  }

  return {
    userId: decoded.userId,
    sessionId: decoded.sessionId,
    tokenType: "refresh",
  };
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);

  if (
    typeof decoded === "string" ||
    decoded.tokenType !== "access" ||
    typeof decoded.userId !== "string" ||
    typeof decoded.sessionId !== "string"
  ) {
    throw new Error("Invalid access token payload");
  }

  return {
    userId: decoded.userId,
    sessionId: decoded.sessionId,
    tokenType: "access",
  };
};

