import type { Request } from "express";
import { AppError } from "./app-error.js";

/**
 * Returns the authenticated user's ID. The authentication middleware sets
 * req.user, so this only throws if a route forgot to use it.
 */
export const getAuthUserId = (req: Request): string => {
  const userId = req.user?.userId;

  if (!userId) {
    throw new AppError(401, "Authentication required");
  }

  return userId;
};

/**
 * Reads a single route param, throwing a 400 if it is missing.
 */
export const getStringParam = (
  value: string | string[] | undefined,
  label: string,
): string => {
  const single = Array.isArray(value) ? value[0] : value;

  if (!single) {
    throw new AppError(400, `${label} is required`);
  }

  return single;
};
