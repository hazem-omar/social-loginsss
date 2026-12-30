import type { Response } from "express";
import type { FieldErrorDetail } from "./app-error.js";

/**
 * Sends the standard success response:
 * { success: true, message, data? }
 */
export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data?: T,
): void => {
  res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  });
};

/**
 * Sends the standard error response:
 * { success: false, message, errors? }
 */
export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: FieldErrorDetail[],
): void => {
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};
