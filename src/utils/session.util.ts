import { Types } from "mongoose";
import Session from "../DB/models/session.model.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpirationDate,
} from "./token.util.js";

import type {
  AuthTokens,
  AccessTokenPayload,
  RefreshTokenPayload,
} from "../modules/auth/auth.types.js";

interface CreateAuthSessionInput {
  userId: Types.ObjectId;
  userAgent?: string | null;
  ipAddress?: string | null;
}

export const createAuthSession = async (
  data: CreateAuthSessionInput,
): Promise<AuthTokens> => {
  const sessionId = new Types.ObjectId();

  const accessPayload: AccessTokenPayload = {
    userId: data.userId.toString(),
    sessionId: sessionId.toString(),
    tokenType: "access",
  };

  const refreshPayload: RefreshTokenPayload = {
    userId: data.userId.toString(),
    sessionId: sessionId.toString(),
    tokenType: "refresh",
  };

  const accessToken = generateAccessToken(accessPayload);
  const refreshToken = generateRefreshToken(refreshPayload);

  await Session.create({
    _id: sessionId,
    userId: data.userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpirationDate(),
    userAgent: data.userAgent ?? null,
    ipAddress: data.ipAddress ?? null,
  });

  return {
    accessToken,
    refreshToken,
  };
};
