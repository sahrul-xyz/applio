import { verifyAccessToken } from "../utils/jwt.js";
import { sendError } from "../utils/api-response.js";
import { User } from "../models/index.js";

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return sendError(res, {
      status: 401,
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }

  const token = header.slice(7).trim();
  try {
    const payload = verifyAccessToken(token);
    const user = await User.findByPk(payload.userId, {
      attributes: { exclude: ["password"] },
    });
    if (!user) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired token",
      });
    }
    req.user = user;
    return next();
  } catch {
    return sendError(res, {
      status: 401,
      code: "UNAUTHORIZED",
      message: "Invalid or expired token",
    });
  }
}
