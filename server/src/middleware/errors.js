import { ZodError } from "zod";

export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFound(req, res, next) {
  next(new AppError(404, "NOT_FOUND", `No route for ${req.method} ${req.path}`));
}

// Express recognises an error handler by its four arguments, so keep all of them.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let code = "INTERNAL_ERROR";
  let message = "Something went wrong. Please try again.";

  if (err instanceof AppError) {
    ({ status, code, message } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    code = "VALIDATION_ERROR";
    message = err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
  } else if (err.name === "ValidationError") {
    status = 400;
    code = "VALIDATION_ERROR";
    message = Object.values(err.errors).map((e) => e.message).join("; ");
  } else if (err.code === 11000) {
    status = 409;
    code = "ALREADY_EXISTS";
    message = `Another record already uses this ${Object.keys(err.keyPattern ?? {}).join(", ") || "value"}.`;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    code = "INVALID_JSON";
    message = "The request body is not valid JSON.";
  } else if (err.type === "entity.too.large") {
    status = 413;
    code = "BODY_TOO_LARGE";
    message = "The request body is too large.";
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ error: { code, message } });
}
