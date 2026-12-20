import { env } from "../config/environment.js";
import { sendError } from "../utils/api-response.js";

export function csrfProtection(req, res, next) {
  const origin = req.headers.origin;
  const requestedWith = req.headers["x-requested-with"];
  const allowedOrigins = env.clientUrl
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin) || requestedWith !== "XMLHttpRequest") {
    return sendError(res, {
      status: 403,
      code: "FORBIDDEN",
      message: "Invalid request origin",
    });
  }
  return next();
}
