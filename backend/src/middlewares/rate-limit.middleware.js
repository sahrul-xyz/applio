import { rateLimit } from "express-rate-limit";
import { env } from "../config/environment.js";

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === "test",
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      code: "RATE_LIMITED",
      message: "Too many requests",
    });
  },
});
