import { generateKeyPairSync, sign } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  app,
  request,
  sequelize,
  CSRF_HEADERS,
  extractSessionCookie,
  resetDatabase,
  createUserAndLogin,
} from "./helpers.js";
import { GoogleCalendarConnection, User } from "../src/models/index.js";
import { env } from "../src/config/environment.js";
import { decryptGoogleToken } from "../src/utils/google-token.js";

const BASE = "/api/v1";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "RS256", use: "sig" };

function makeIdToken(profile) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: "RS256", typ: "JWT", kid: "test-key" })
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: "https://accounts.google.com",
      aud: env.googleClientId,
      iat: now,
      exp: now + 3600,
      email_verified: true,
      picture: "https://example.com/avatar.png",
      ...profile,
    })
  ).toString("base64url");
  const signature = sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), privateKey).toString(
    "base64url"
  );
  return `${header}.${payload}.${signature}`;
}

function mockGoogleFetch({ profile, refreshToken = "google-refresh-token", scope = "openid email https://www.googleapis.com/auth/calendar.events" }) {
  const fetchMock = vi.fn(async (input, init = {}) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input?.url ?? String(input);
    if (String(url).startsWith("https://oauth2.googleapis.com/token")) {
      return new Response(
        JSON.stringify({
          access_token: "google-access-token",
          refresh_token: refreshToken,
          expires_in: 3600,
          token_type: "Bearer",
          scope,
          id_token: makeIdToken(profile),
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (String(url).startsWith("https://www.googleapis.com/oauth2/v3/certs")) {
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    throw new Error(`Unexpected Google fetch: ${url} ${init.method ?? "GET"}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function googleLogin(profile, options = {}) {
  mockGoogleFetch({ profile, ...options });
  const start = await request(app)
    .post(`${BASE}/auth/sign-in/social`)
    .set(CSRF_HEADERS)
    .send({
      provider: "google",
      callbackURL: "http://localhost:5173/dashboard",
      errorCallbackURL: "http://localhost:5173/login?error=google",
    });
  expect(start.status).toBe(200);
  const state = new URL(start.body.url).searchParams.get("state");
  const stateCookies = (start.headers["set-cookie"] ?? [])
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
  const callback = await request(app)
    .get(`${BASE}/auth/callback/google`)
    .set("Cookie", stateCookies)
    .query({ code: "mock-code", state });
  const session = extractSessionCookie(callback);
  const authHeaders = session ? { Cookie: `${session.name}=${session.value}` } : {};
  return { callback, session, authHeaders };
}

beforeEach(resetDatabase);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await sequelize.close();
});

describe("google login", () => {
  it("creates a user, auto-connects calendar, hides Google tokens, and starts a session", async () => {
    const { authHeaders, callback } = await googleLogin({
      sub: "google-sub-new",
      email: "newgoogle@gmail.com",
      name: "Google User",
    });
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe("http://localhost:5173/dashboard");
    expect(extractSessionCookie(callback)).not.toBeNull();

    const users = await User.findAll();
    expect(users).toHaveLength(1);
    expect(users[0].email).toBe("newgoogle@gmail.com");
    expect(users[0].name).toBe("Google User");

    const connection = await GoogleCalendarConnection.findOne({
      where: { user_id: users[0].id },
    });
    expect(connection).not.toBeNull();
    expect(connection.connection_status).toBe("connected");
    expect(connection.google_subject).toBe("google-sub-new");
    expect(connection.google_email).toBe("newgoogle@gmail.com");
    expect(decryptGoogleToken(connection.refresh_token_encrypted)).toBe("google-refresh-token");

    const [accounts] = await sequelize.query(
      "SELECT * FROM accounts WHERE user_id = :userId",
      { replacements: { userId: users[0].id } }
    );
    expect(accounts).toHaveLength(1);
    expect(accounts[0].provider_id).toBe("google");
    expect(accounts[0].access_token).toBeNull();
    expect(accounts[0].refresh_token).toBeNull();
    expect(accounts[0].id_token).toBeNull();

    const me = await request(app).get(`${BASE}/auth/me`).set(authHeaders);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("newgoogle@gmail.com");
    expect(me.body.data.has_password).toBe(false);
  });

  it("reuses the same user on repeated Google login", async () => {
    const profile = { sub: "google-sub-repeat", email: "repeat@gmail.com", name: "Repeat User" };
    const first = await googleLogin(profile);
    expect(first.callback.status).toBe(302);
    const firstUserId = (await User.findOne({ where: { email: profile.email } })).id;

    const second = await googleLogin(profile);
    expect(second.callback.status).toBe(302);
    expect(await User.count()).toBe(1);
    expect(await GoogleCalendarConnection.count()).toBe(1);
    const users = await User.findAll();
    expect(Number(users[0].id)).toBe(Number(firstUserId));
    const [accounts] = await sequelize.query(
      "SELECT access_token, refresh_token, id_token FROM accounts WHERE user_id = :userId",
      { replacements: { userId: users[0].id } }
    );
    expect(accounts[0]).toMatchObject({
      access_token: null,
      refresh_token: null,
      id_token: null,
    });
  });

  it("reconnects calendar on a later Google login after disconnect", async () => {
    const profile = { sub: "google-sub-reconnect", email: "reconnect@gmail.com", name: "Reconnect" };
    const first = await googleLogin(profile);
    expect(first.callback.status).toBe(302);

    const disconnect = await request(app)
      .delete(`${BASE}/integrations/google-calendar/disconnect`)
      .set(first.authHeaders);
    expect(disconnect.status).toBe(204);
    expect(await GoogleCalendarConnection.count()).toBe(0);

    const second = await googleLogin(profile);
    expect(second.callback.status).toBe(302);
    const connections = await GoogleCalendarConnection.findAll();
    expect(connections).toHaveLength(1);
    expect(connections[0].connection_status).toBe("connected");
    expect(decryptGoogleToken(connections[0].refresh_token_encrypted)).toBe("google-refresh-token");
  });

  it("auto-links an existing email/password account and keeps password login working", async () => {
    const existing = await createUserAndLogin({ email: "existing@gmail.com" });

    const { callback } = await googleLogin({
      sub: "google-sub-link",
      email: existing.email,
      name: "Existing User",
    });
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe("http://localhost:5173/dashboard");

    expect(await User.count()).toBe(1);
    const user = await User.findOne({ where: { email: existing.email } });
    expect(Number(user.id)).toBe(existing.userId);

    const [accounts] = await sequelize.query(
      "SELECT provider_id FROM accounts WHERE user_id = :userId ORDER BY provider_id",
      { replacements: { userId: user.id } }
    );
    expect(accounts.map((row) => row.provider_id)).toEqual(["credential", "google"]);

    const connection = await GoogleCalendarConnection.findOne({
      where: { user_id: user.id },
    });
    expect(connection).not.toBeNull();
    expect(connection.google_subject).toBe("google-sub-link");

    const passwordLogin = await request(app)
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email: existing.email, password: existing.password });
    expect(passwordLogin.status).toBe(200);
  });

  it("still logs in when the Google account is already connected to another Applio user", async () => {
    const owner = await createUserAndLogin({ email: "owner@gmail.com" });
    await GoogleCalendarConnection.create({
      user_id: owner.userId,
      google_subject: "google-sub-conflict",
      google_email: "conflict@gmail.com",
      refresh_token_encrypted: "encrypted-token",
      granted_scopes: "openid email",
      connection_status: "connected",
    });

    const { authHeaders, callback } = await googleLogin({
      sub: "google-sub-conflict",
      email: "conflict@gmail.com",
      name: "Conflict User",
    });
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe("http://localhost:5173/dashboard");
    expect(extractSessionCookie(callback)).not.toBeNull();

    const connections = await GoogleCalendarConnection.findAll();
    expect(connections).toHaveLength(1);
    expect(Number(connections[0].user_id)).toBe(owner.userId);
    expect(connections[0].refresh_token_encrypted).toBe("encrypted-token");

    const me = await request(app).get(`${BASE}/auth/me`).set(authHeaders);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("conflict@gmail.com");
  });

  it("lets a Google-created user set a password and then sign in with email", async () => {
    const { authHeaders, callback } = await googleLogin({
      sub: "google-sub-password",
      email: "googlepass@gmail.com",
      name: "Google Pass",
    });
    expect(callback.status).toBe(302);

    const before = await request(app).get(`${BASE}/auth/me`).set(authHeaders);
    expect(before.body.data.has_password).toBe(false);

    const setPassword = await request(app)
      .patch(`${BASE}/users/me/password`)
      .set(authHeaders)
      .set(CSRF_HEADERS)
      .send({ new_password: "NewStrongPassword456" });
    expect(setPassword.status).toBe(200);

    const after = await request(app).get(`${BASE}/auth/me`).set(authHeaders);
    expect(after.body.data.has_password).toBe(true);

    const emailLogin = await request(app)
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email: "googlepass@gmail.com", password: "NewStrongPassword456" });
    expect(emailLogin.status).toBe(200);
  });
});
