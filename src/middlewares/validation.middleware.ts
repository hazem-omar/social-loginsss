import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { sendError } from "../utils/response.util.js";

export const validate = (
  schema: ZodType,
  source: "body" | "params" = "body",
): RequestHandler => {
  return (req, res, next) => {
    const data = source === "params" ? req.params : req.body;

    const result = schema.safeParse(data);

    if (!result.success) {
      sendError(
        res,
        400,
        "Validation failed",
        result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
      return;
    }

    if (source === "body") {
      req.body = result.data;
    }

    next();
  };
};
