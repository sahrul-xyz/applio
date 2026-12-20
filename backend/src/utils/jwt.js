import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/environment.js";

export function signAccessToken(userId) {
  return jwt.sign({ userId }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}

export function signRefreshToken(userId) {
  return jwt.sign({ userId }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
    jwtid: crypto.randomUUID(),
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

export function getTokenExpiresAt(token) {
  const decoded = jwt.decode(token);
  return new Date(decoded.exp * 1000);
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
