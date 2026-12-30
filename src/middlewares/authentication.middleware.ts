import type { RequestHandler } from "express";
import Session from "../DB/models/session.model.js";
import { verifyAccessToken } from "../utils/token.util.js";
import { AppError } from "../utils/app-error.js";

// Async errors thrown here are forwarded to the global error middleware
// automatically (Express 5).
export const authentication: RequestHandler = async (req, _res, next) => {
  // 1. Get Authorization Header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required");
  }

  // 2. Extract Access Token
  const accessToken = authHeader.split(" ")[1];

  if (!accessToken) {
    throw new AppError(401, "Invalid authorization header");
  }

  // 3. Verify Access Token
  let payload;

  try {
    payload = verifyAccessToken(accessToken);
  } catch {
    throw new AppError(401, "Invalid or expired access token");
  }

  // 4. Check Active Session
  const session = await Session.findOne({
    _id: payload.sessionId,
    userId: payload.userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new AppError(401, "Session is invalid or has been revoked");
  }

  // 5. Attach User Payload to Request
  req.user = payload;

  // 6. Continue
  next();
};
