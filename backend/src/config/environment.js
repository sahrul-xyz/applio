import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  cookieSameSite: process.env.COOKIE_SAME_SITE || "none",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI ||
    "http://localhost:5000/api/v1/integrations/google-calendar/callback",
  googleTokenEncryptionKey:
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY || "dev_google_token_encryption_key",
  betterAuthSecret: process.env.BETTER_AUTH_SECRET || "dev_better_auth_secret",
  betterAuthUrl: process.env.BETTER_AUTH_URL || "http://localhost:5000",
};
