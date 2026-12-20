import { env } from "../config/environment.js";

export const REFRESH_COOKIE_NAME = "refreshToken";
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === "production" || env.cookieSameSite === "none",
    sameSite: env.cookieSameSite,
    path: REFRESH_COOKIE_PATH,
  };
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions());
}
