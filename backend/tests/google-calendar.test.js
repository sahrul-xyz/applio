import { createHash } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  app,
  request,
  sequelize,
  resetDatabase,
  createUserAndLogin,
  validApplication,
} from "./helpers.js";
import {
  GoogleCalendarConnection,
  Interview,
  OAuthState,
} from "../src/models/index.js";
import { env } from "../src/config/environment.js";
import { decryptGoogleToken, encryptGoogleToken } from "../src/utils/google-token.js";

const BASE = "/api/v1";
const GOOGLE_CALENDAR = `${BASE}/integrations/google-calendar`;

beforeEach(resetDatabase);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await sequelize.close();
});

function hashState(value) {
  return createHash("sha256").update(value).digest("hex");
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function fakeIdToken(payload) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "none" })}.${encode(payload)}.signature`;
}

async function createApplication(token, overrides = {}) {
  const res = await request(app)
    .post(`${BASE}/applications`)
    .set("Authorization", `Bearer ${token}`)
    .send(validApplication(overrides));
  return res.body.data;
}

function interviewPayload(applicationId, overrides = {}) {
  return {
    application_id: applicationId,
    interview_date: "2026-12-05T09:00:00+07:00",
    duration_minutes: 60,
    timezone: "Asia/Jakarta",
    interview_type: "Online",
    location: "Jakarta",
    meeting_url: "https://meet.example.com/123",
    notes: "Prepare portfolio",
    ...overrides,
  };
}

async function createInterview(token, applicationId, overrides = {}) {
  return request(app)
    .post(`${BASE}/interviews`)
    .set("Authorization", `Bearer ${token}`)
    .send(interviewPayload(applicationId, overrides));
}

async function connectGoogle(userId, overrides = {}) {
  return GoogleCalendarConnection.create({
    user_id: userId,
    google_subject: `sub-${userId}`,
    google_email: "user@gmail.com",
    refresh_token_encrypted: encryptGoogleToken("refresh-token"),
    granted_scopes: "openid email https://www.googleapis.com/auth/calendar.events",
    connection_status: "connected",
    ...overrides,
  });
}

function installGoogleFetch({ events = {}, tokenResponse, calendarStatus = 200 } = {}) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const target = String(url);
    if (target.startsWith("https://oauth2.googleapis.com/token")) {
      return tokenResponse ? tokenResponse(options) : jsonResponse({ access_token: "access-token" });
    }
    if (target.startsWith("https://oauth2.googleapis.com/revoke")) {
      return jsonResponse({});
    }
    if (target.includes("/calendar/v3/")) {
      if (calendarStatus >= 400) {
        return jsonResponse({ error: { message: "calendar failure" } }, calendarStatus);
      }
      const method = options.method ?? "GET";
      if (method === "DELETE" && events.deleteNotFound) {
        return jsonResponse({ error: { message: "not found" } }, 404);
      }
      if (method === "DELETE") return jsonResponse(null, 204);
      if (method === "PUT" && events.updateNotFound) {
        return jsonResponse({ error: { message: "not found" } }, 404);
      }
      return jsonResponse({ id: events.id ?? "evt-1" });
    }
    throw new Error(`Unexpected fetch URL: ${target}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function calendarCalls(fetchMock, method) {
  return fetchMock.mock.calls.filter(
    ([url, options]) =>
      String(url).includes("/calendar/v3/") && (options?.method ?? "GET") === method
  );
}

describe("google calendar integration", () => {
  it("returns not_connected status and creates a hashed single-use OAuth state on connect", async () => {
    const user = await createUserAndLogin();

    const empty = await request(app)
      .get(`${GOOGLE_CALENDAR}/status`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual({
      connection_status: "not_connected",
      google_email: null,
      connected_at: null,
      updated_at: null,
    });

    const connect = await request(app)
      .get(`${GOOGLE_CALENDAR}/connect`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(connect.status).toBe(200);
    const authorizationUrl = new URL(connect.body.data.authorization_url);
    expect(authorizationUrl.origin).toBe("https://accounts.google.com");
    expect(authorizationUrl.searchParams.get("scope")).toContain(
      "https://www.googleapis.com/auth/calendar.events"
    );
    expect(authorizationUrl.searchParams.get("access_type")).toBe("offline");
    expect(authorizationUrl.searchParams.get("prompt")).toBe("consent");

    const rawState = authorizationUrl.searchParams.get("state");
    const state = await OAuthState.findOne({ where: { state_hash: hashState(rawState) } });
    expect(state).not.toBeNull();
    expect(Number(state.user_id)).toBe(user.userId);
    expect(state.used_at).toBeNull();
    expect(new Date(state.expires_at).getTime()).toBeGreaterThan(Date.now());
  });

  it("rejects invalid, expired, and reused callback states", async () => {
    const user = await createUserAndLogin();
    const invalid = await request(app).get(`${GOOGLE_CALENDAR}/callback?code=x&state=unknown`);
    expect(invalid.status).toBe(400);

    const rawExpired = "expired-state";
    await OAuthState.create({
      user_id: user.userId,
      state_hash: hashState(rawExpired),
      expires_at: new Date(Date.now() - 1000),
    });
    const expired = await request(app).get(
      `${GOOGLE_CALENDAR}/callback?code=x&state=${rawExpired}`
    );
    expect(expired.status).toBe(400);

    const rawUsed = "used-state";
    await OAuthState.create({
      user_id: user.userId,
      state_hash: hashState(rawUsed),
      expires_at: new Date(Date.now() + 600000),
      used_at: new Date(),
    });
    const reused = await request(app).get(`${GOOGLE_CALENDAR}/callback?code=x&state=${rawUsed}`);
    expect(reused.status).toBe(400);
  });

  it("redirects denied Google OAuth responses and marks the state used", async () => {
    const user = await createUserAndLogin();
    const rawState = "denied-state";
    const state = await OAuthState.create({
      user_id: user.userId,
      state_hash: hashState(rawState),
      expires_at: new Date(Date.now() + 600000),
    });

    const res = await request(app).get(
      `${GOOGLE_CALENDAR}/callback?error=access_denied&state=${rawState}`
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`${env.clientUrl}/settings/calendar?status=denied`);
    await state.reload();
    expect(state.used_at).not.toBeNull();
  });

  it("exchanges the code, stores an encrypted refresh token, and hides secrets from status", async () => {
    const user = await createUserAndLogin();
    const rawState = "success-state";
    await OAuthState.create({
      user_id: user.userId,
      state_hash: hashState(rawState),
      expires_at: new Date(Date.now() + 600000),
    });
    installGoogleFetch({
      tokenResponse: () =>
        jsonResponse({
          access_token: "google-access-token",
          refresh_token: "google-refresh-token",
          scope: "openid email https://www.googleapis.com/auth/calendar.events",
          id_token: fakeIdToken({ sub: "google-sub-1", email: "sahrul@gmail.com" }),
        }),
    });

    const res = await request(app).get(
      `${GOOGLE_CALENDAR}/callback?code=auth-code&state=${rawState}`
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`${env.clientUrl}/settings/calendar?status=success`);

    const connection = await GoogleCalendarConnection.findOne({
      where: { user_id: user.userId },
    });
    expect(connection).not.toBeNull();
    expect(connection.connection_status).toBe("connected");
    expect(connection.google_subject).toBe("google-sub-1");
    expect(connection.google_email).toBe("sahrul@gmail.com");
    expect(connection.refresh_token_encrypted).not.toContain("google-refresh-token");
    expect(decryptGoogleToken(connection.refresh_token_encrypted)).toBe("google-refresh-token");

    const status = await request(app)
      .get(`${GOOGLE_CALENDAR}/status`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(status.status).toBe(200);
    expect(status.body.data.connection_status).toBe("connected");
    expect(status.body.data.google_email).toBe("sahrul@gmail.com");
    expect(JSON.stringify(status.body)).not.toContain("refresh_token_encrypted");
    expect(JSON.stringify(status.body)).not.toContain("google-refresh-token");
  });

  it("redirects conflict when the Google account is already linked to another user", async () => {
    const owner = await createUserAndLogin();
    const other = await createUserAndLogin();
    await connectGoogle(owner.userId, { google_subject: "shared-subject" });
    const rawState = "conflict-state";
    await OAuthState.create({
      user_id: other.userId,
      state_hash: hashState(rawState),
      expires_at: new Date(Date.now() + 600000),
    });
    installGoogleFetch({
      tokenResponse: () =>
        jsonResponse({
          access_token: "access",
          refresh_token: "refresh",
          id_token: fakeIdToken({ sub: "shared-subject", email: "other@gmail.com" }),
        }),
    });

    const res = await request(app).get(
      `${GOOGLE_CALENDAR}/callback?code=abc&state=${rawState}`
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`${env.clientUrl}/settings/calendar?status=conflict`);
    expect(
      await GoogleCalendarConnection.count({ where: { user_id: other.userId } })
    ).toBe(0);
  });

  it("resets interview sync fields when reconnecting with a different Google account", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    const connection = await connectGoogle(user.userId, {
      google_subject: "old-subject",
      google_email: "old@gmail.com",
    });
    const interview = await Interview.create({
      application_id: application.id,
      interview_date: new Date("2026-12-05T02:00:00.000Z"),
      duration_minutes: 60,
      timezone: "Asia/Jakarta",
      interview_type: "Online",
      google_event_id: "old-event",
      calendar_sync_status: "synced",
      last_calendar_sync_at: new Date(),
      calendar_sync_error: "old error",
    });
    const rawState = "reconnect-state";
    await OAuthState.create({
      user_id: user.userId,
      state_hash: hashState(rawState),
      expires_at: new Date(Date.now() + 600000),
    });
    installGoogleFetch({
      tokenResponse: () =>
        jsonResponse({
          access_token: "access",
          refresh_token: "new-refresh",
          id_token: fakeIdToken({ sub: "new-subject", email: "new@gmail.com" }),
        }),
    });

    const res = await request(app).get(
      `${GOOGLE_CALENDAR}/callback?code=abc&state=${rawState}`
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`${env.clientUrl}/settings/calendar?status=success`);
    await connection.reload();
    expect(connection.google_subject).toBe("new-subject");
    expect(decryptGoogleToken(connection.refresh_token_encrypted)).toBe("new-refresh");
    await interview.reload();
    expect(interview.google_event_id).toBeNull();
    expect(interview.calendar_sync_status).toBe("not_connected");
    expect(interview.last_calendar_sync_at).toBeNull();
    expect(interview.calendar_sync_error).toBeNull();
  });

  it("disconnects by revoking best-effort and deleting local credentials", async () => {
    const user = await createUserAndLogin();
    const connection = await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch();

    const res = await request(app)
      .delete(`${GOOGLE_CALENDAR}/disconnect`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(res.status).toBe(204);
    expect(await GoogleCalendarConnection.findByPk(connection.id)).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("oauth2.googleapis.com/revoke"),
      expect.objectContaining({ method: "POST" })
    );
  });

  it("creates a Google event with reminder 24 hours before the interview", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-created" } });

    const res = await createInterview(user.token, application.id);
    expect(res.status).toBe(201);
    expect(res.body.data.calendar_sync_status).toBe("synced");
    expect(res.body.data.google_event_id).toBe("evt-created");
    expect(res.body.data.last_calendar_sync_at).not.toBeNull();

    const createCalls = calendarCalls(fetchMock, "POST");
    expect(createCalls).toHaveLength(1);
    const body = JSON.parse(createCalls[0][1].body);
    expect(body.summary).toBe("Interview – Google – Frontend Developer Intern");
    expect(body.start).toEqual({
      dateTime: "2026-12-05T02:00:00.000Z",
      timeZone: "Asia/Jakarta",
    });
    expect(body.end.dateTime).toBe("2026-12-05T03:00:00.000Z");
    expect(body.reminders).toEqual({
      useDefault: false,
      overrides: [{ method: "popup", minutes: 1440 }],
    });
  });

  it("updates the existing Google event without creating a duplicate", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-created" } });
    const created = await createInterview(user.token, application.id);
    const id = created.body.data.id;

    const updated = await request(app)
      .put(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send(interviewPayload(application.id, { interview_date: "2026-12-06T10:00:00+07:00" }));
    expect(updated.status).toBe(200);
    expect(updated.body.data.calendar_sync_status).toBe("synced");
    expect(updated.body.data.google_event_id).toBe("evt-created");
    expect(calendarCalls(fetchMock, "POST")).toHaveLength(1);
    expect(calendarCalls(fetchMock, "PUT")).toHaveLength(1);
    expect(calendarCalls(fetchMock, "PUT")[0][0]).toContain("/events/evt-created");
  });

  it("keeps the local interview failed when Google rejects event creation", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    installGoogleFetch({ calendarStatus: 500 });

    const res = await createInterview(user.token, application.id);
    expect(res.status).toBe(201);
    expect(res.body.data.calendar_sync_status).toBe("failed");
    expect(res.body.data.calendar_sync_error).toBeTruthy();
    expect(res.body.data.google_event_id).toBeNull();
  });

  it("revokes the connection when Google returns invalid_grant", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    const connection = await connectGoogle(user.userId);
    installGoogleFetch({
      tokenResponse: () => jsonResponse({ error: "invalid_grant" }, 400),
    });

    const res = await createInterview(user.token, application.id);
    expect(res.status).toBe(201);
    expect(res.body.data.calendar_sync_status).toBe("failed");
    await connection.reload();
    expect(connection.connection_status).toBe("revoked");
  });

  it("retries calendar sync manually and returns 409 when not connected", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    const withoutConnection = await createInterview(user.token, application.id);
    expect(withoutConnection.body.data.calendar_sync_status).toBe("not_connected");

    const refused = await request(app)
      .post(`${BASE}/interviews/${withoutConnection.body.data.id}/calendar-sync`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe("GOOGLE_NOT_CONNECTED");

    await connectGoogle(user.userId);
    installGoogleFetch({ events: { id: "evt-retry" } });
    const synced = await request(app)
      .post(`${BASE}/interviews/${withoutConnection.body.data.id}/calendar-sync`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(synced.status).toBe(200);
    expect(synced.body.data.calendar_sync_status).toBe("synced");
    expect(synced.body.data.google_event_id).toBe("evt-retry");
  });

  it("returns 502 on manual sync failure but keeps the interview", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-first" } });
    const created = await createInterview(user.token, application.id);
    expect(created.body.data.calendar_sync_status).toBe("synced");

    fetchMock.mockImplementation(async (url, options = {}) => {
      const target = String(url);
      if (target.includes("oauth2.googleapis.com/token")) {
        return jsonResponse({ access_token: "access-token" });
      }
      return jsonResponse({ error: { message: "failure" } }, 500);
    });

    const failed = await request(app)
      .post(`${BASE}/interviews/${created.body.data.id}/calendar-sync`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(failed.status).toBe(502);
    expect(failed.body.code).toBe("GOOGLE_CALENDAR_ERROR");
    const stored = await Interview.findByPk(created.body.data.id);
    expect(stored).not.toBeNull();
    expect(stored.calendar_sync_status).toBe("failed");
  });

  it("deletes the remote Google event before deleting an interview", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-delete" } });
    const created = await createInterview(user.token, application.id);

    const deleted = await request(app)
      .delete(`${BASE}/interviews/${created.body.data.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);
    expect(await Interview.findByPk(created.body.data.id)).toBeNull();
    expect(calendarCalls(fetchMock, "DELETE")).toHaveLength(1);
  });

  it("treats an already missing Google event as deleted", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-missing" } });
    const created = await createInterview(user.token, application.id);
    fetchMock.mockImplementation(async (url, options = {}) => {
      if (String(url).includes("oauth2.googleapis.com/token")) {
        return jsonResponse({ access_token: "access-token" });
      }
      if (String(url).includes("/calendar/v3/")) {
        return jsonResponse({ error: { message: "not found" } }, 404);
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const deleted = await request(app)
      .delete(`${BASE}/interviews/${created.body.data.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);
  });

  it("holds local deletion when remote Google deletion fails", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-hold" } });
    const created = await createInterview(user.token, application.id);
    fetchMock.mockImplementation(async (url, options = {}) => {
      if (String(url).includes("oauth2.googleapis.com/token")) {
        return jsonResponse({ access_token: "access-token" });
      }
      if (String(url).includes("/calendar/v3/")) {
        return jsonResponse({ error: { message: "failure" } }, 500);
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const deleted = await request(app)
      .delete(`${BASE}/interviews/${created.body.data.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(502);
    expect(deleted.body.code).toBe("GOOGLE_CALENDAR_ERROR");
    expect(await Interview.findByPk(created.body.data.id)).not.toBeNull();
  });

  it("deletes all child Google events before deleting an application, and holds on failure", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    await connectGoogle(user.userId);
    const fetchMock = installGoogleFetch({ events: { id: "evt-child" } });
    const first = await createInterview(user.token, application.id);
    const second = await createInterview(user.token, application.id, {
      interview_date: "2026-12-07T09:00:00+07:00",
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(calendarCalls(fetchMock, "POST")).toHaveLength(2);

    fetchMock.mockImplementation(async (url, options = {}) => {
      if (String(url).includes("oauth2.googleapis.com/token")) {
        return jsonResponse({ access_token: "access-token" });
      }
      if (String(url).includes("/calendar/v3/")) {
        return jsonResponse({ error: { message: "failure" } }, 500);
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const held = await request(app)
      .delete(`${BASE}/applications/${application.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(held.status).toBe(502);
    expect(
      await request(app)
        .get(`${BASE}/applications/${application.id}`)
        .set("Authorization", `Bearer ${user.token}`)
    ).toHaveProperty("status", 200);

    fetchMock.mockImplementation(async (url, options = {}) => {
      if (String(url).includes("oauth2.googleapis.com/token")) {
        return jsonResponse({ access_token: "access-token" });
      }
      if (String(url).includes("/calendar/v3/")) {
        return jsonResponse(null, 204);
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const deleted = await request(app)
      .delete(`${BASE}/applications/${application.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);
    expect(
      await request(app)
        .get(`${BASE}/applications/${application.id}`)
        .set("Authorization", `Bearer ${user.token}`)
    ).toHaveProperty("status", 404);
  });
});
