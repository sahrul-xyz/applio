import bcrypt from "bcrypt";
import { createPool } from "mysql2/promise";
import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { env } from "./environment.js";
import databaseConfig from "./database.cjs";
import { Account, User } from "../models/index.js";
import { connectGoogleAccount } from "../services/calendar-sync.service.js";

const config = databaseConfig[process.env.NODE_ENV || "development"];
const pool = createPool({
  host: config.host,
  port: config.port,
  user: config.username,
  password: config.password,
  database: config.database,
  timezone: "Z",
  waitForConnections: true,
  allowPublicKeyRetrieval: true,
});

const secureCookies = env.nodeEnv === "production" || env.cookieSameSite === "none";

async function syncGoogleLogin(account) {
  if (account?.providerId !== "google" || !account.refreshToken) return;
  const user = await User.findByPk(account.userId);
  if (!user) return;
  try {
    await connectGoogleAccount({
      userId: Number(user.id),
      googleSubject: String(account.accountId),
      googleEmail: user.email,
      refreshToken: account.refreshToken,
      scopes: account.scope || "",
    });
  } catch (error) {
    if (error.code !== "GOOGLE_ACCOUNT_ALREADY_CONNECTED") throw error;
  }
}

async function afterGoogleAccountSaved(account) {
  if (account?.providerId !== "google") return;
  await Account.update(
    { access_token: null, refresh_token: null, id_token: null },
    { where: { id: account.id } }
  );
  await syncGoogleLogin(account);
}

export const auth = betterAuth({
  database: pool,
  baseURL: env.betterAuthUrl,
  basePath: "/api/v1/auth",
  secret: env.betterAuthSecret,
  trustedOrigins: [env.clientUrl],
  plugins: [bearer()],
  emailAndPassword: {
    enabled: true,
    password: {
      hash: async (password) => bcrypt.hash(password, 10),
      verify: async ({ hash, password }) => bcrypt.compare(password, hash),
    },
  },
  socialProviders: {
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
      accessType: "offline",
      prompt: "consent",
      scope: ["openid", "email", "https://www.googleapis.com/auth/calendar.events"],
    },
  },
  account: {
    modelName: "accounts",
    fields: {
      userId: "user_id",
      accountId: "account_id",
      providerId: "provider_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      requireLocalEmailVerified: false,
    },
  },
  databaseHooks: {
    account: {
      create: { after: afterGoogleAccountSaved },
      update: { after: afterGoogleAccountSaved },
    },
  },
  user: {
    modelName: "users",
    fields: {
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  session: {
    modelName: "sessions",
    fields: {
      userId: "user_id",
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
    },
  },
  verification: {
    modelName: "verifications",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  advanced: {
    database: { generateId: "serial" },
    useSecureCookies: secureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: env.cookieSameSite,
      secure: secureCookies,
      path: "/",
    },
  },
});
