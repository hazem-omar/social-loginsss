export interface FieldErrorDetail {
  field: string;
  message: string;
}

/**
 * An error that is expected during normal operation (bad input, missing
 * resource, forbidden action). Thrown from services and controllers and
 * converted into a JSON response by the global error middleware.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly errors?: FieldErrorDetail[];

  constructor(statusCode: number, message: string, errors?: FieldErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
}
