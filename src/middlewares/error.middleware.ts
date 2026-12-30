import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { AppError, type FieldErrorDetail } from "../utils/app-error.js";
import { sendError } from "../utils/response.util.js";

interface HttpError {
  statusCode: number;
  message: string;
  errors?: FieldErrorDetail[];
}

const isMongoDuplicateKeyError = (
  error: unknown,
): error is { code: 11000; keyValue?: Record<string, unknown> } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code: unknown }).code === 11000;

const isMalformedJsonError = (error: unknown): boolean =>
  error instanceof SyntaxError &&
  "status" in error &&
  (error as { status: unknown }).status === 400 &&
  "body" in error;

const isPayloadTooLargeError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  (error as { type: unknown }).type === "entity.too.large";

/**
 * Maps any thrown value to an HTTP status and a client-safe message.
 * Unknown errors become a generic 500 so internal details never leak.
 */
const toHttpError = (error: unknown): HttpError => {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
    };
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return { statusCode: 413, message: "File is too large. Maximum size is 2 MB" };
    }

    return { statusCode: 400, message: `Upload error: ${error.message}` };
  }

  if (error instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: `Invalid ${error.path}` };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return {
      statusCode: 400,
      message: "Validation failed",
      errors: Object.values(error.errors).map((detail) => ({
        field: detail.path,
        message: detail.message,
      })),
    };
  }

  if (isMongoDuplicateKeyError(error)) {
    const field = Object.keys(error.keyValue ?? {})[0];
    return {
      statusCode: 409,
      message: field ? `${field} already exists` : "Duplicate value",
    };
  }

  if (isMalformedJsonError(error)) {
    return { statusCode: 400, message: "Malformed JSON in request body" };
  }

  if (isPayloadTooLargeError(error)) {
    return { statusCode: 413, message: "Request body is too large" };
  }

  return { statusCode: 500, message: "Internal server error" };
};

/** Handles requests that did not match any route. */
export const notFoundHandler: RequestHandler = (req, res) => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};

/** Global error handler. Must be registered after all routes. */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const httpError = toHttpError(error);

  if (httpError.statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}] Unhandled error:`, error);
  }

  sendError(res, httpError.statusCode, httpError.message, httpError.errors);
};
