import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";
import { User } from "../models/index.js";
import { sendError } from "../utils/api-response.js";

function unauthorized(res) {
  return sendError(res, {
    status: 401,
    code: "UNAUTHORIZED",
    message: "Invalid or expired token",
  });
}

export async function authenticate(req, res, next) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user) return unauthorized(res);
    const user = await User.findByPk(session.user.id);
    if (!user) return unauthorized(res);
    req.user = user;
    return next();
  } catch {
    return unauthorized(res);
  }
}
