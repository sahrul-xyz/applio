import { sendError } from "../utils/api-response.js";

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      return sendError(res, {
        status: 422,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        errors,
      });
    }
    req.body = result.data;
    return next();
  };
}

export function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "params",
        message: issue.message,
      }));
      return sendError(res, {
        status: 422,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        errors,
      });
    }
    req.params = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "query",
        message: issue.message,
      }));
      return sendError(res, {
        status: 422,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        errors,
      });
    }
    req.validatedQuery = result.data;
    return next();
  };
}
