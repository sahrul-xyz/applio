import { beforeEach, afterAll, describe, expect, it } from "vitest";
import {
  app,
  request,
  sequelize,
  CSRF_HEADERS,
  extractRefreshCookie,
  resetDatabase,
  createUserAndLogin,
} from "./helpers.js";

const BASE = "/api/v1";

beforeEach(resetDatabase);
afterAll(async () => {
  await sequelize.close();
});

describe("auth", () => {
  it("registers a user, normalizes email, and rejects duplicates", async () => {
    const payload = {
      name: "Sahrul",
      email: "Sahrul@Example.com",
      password: "StrongPassword123",
    };

    const created = await request(app).post(`${BASE}/auth/register`).send(payload);
    expect(created.status).toBe(201);
    expect(created.body.data.email).toBe("sahrul@example.com");
    expect(created.body.data.password).toBeUndefined();

    const duplicate = await request(app)
      .post(`${BASE}/auth/register`)
      .send({ ...payload, email: "sahrul@example.com" });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe("DUPLICATE_EMAIL");
  });

  it("validates registration input", async () => {
    const res = await request(app)
      .post(`${BASE}/auth/register`)
      .send({ name: "", email: "not-an-email", password: "123" });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it("logs in and returns an HttpOnly refresh cookie", async () => {
    const { email, password } = await createUserAndLogin();

    const login = await request(app).post(`${BASE}/auth/login`).send({ email, password });
    expect(login.status).toBe(200);
    expect(login.body.data.accessToken).toBeTruthy();
    expect(login.headers["set-cookie"].join(";")).toContain("HttpOnly");
    expect(login.headers["set-cookie"].join(";")).toContain("SameSite=None");
    expect(login.headers["set-cookie"].join(";")).toContain("Path=/api/v1/auth");
  });

  it("rejects wrong credentials and missing/invalid access tokens", async () => {
    const { email } = await createUserAndLogin();

    const wrong = await request(app)
      .post(`${BASE}/auth/login`)
      .send({ email, password: "WrongPassword123" });
    expect(wrong.status).toBe(401);

    const missing = await request(app).get(`${BASE}/auth/me`);
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get(`${BASE}/auth/me`)
      .set("Authorization", "Bearer invalid.token.value");
    expect(invalid.status).toBe(401);
  });

  it("returns the current user without password", async () => {
    const user = await createUserAndLogin();
    const res = await request(app)
      .get(`${BASE}/auth/me`)
      .set("Authorization", `Bearer ${user.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(user.userId);
    expect(res.body.data.email).toBe(user.email);
    expect(res.body.data.password).toBeUndefined();
  });

  it("requires CSRF headers on refresh and rotates the refresh token", async () => {
    const user = await createUserAndLogin();
    const cookie = `refreshToken=${user.refreshToken}`;

    const noCsrf = await request(app).post(`${BASE}/auth/refresh`).set("Cookie", cookie);
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.code).toBe("FORBIDDEN");

    const refreshed = await request(app)
      .post(`${BASE}/auth/refresh`)
      .set("Cookie", cookie)
      .set(CSRF_HEADERS);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeTruthy();
    const rotated = extractRefreshCookie(refreshed);
    expect(rotated).toBeTruthy();
    expect(rotated).not.toBe(user.refreshToken);

    const reused = await request(app)
      .post(`${BASE}/auth/refresh`)
      .set("Cookie", cookie)
      .set(CSRF_HEADERS);
    expect(reused.status).toBe(401);
  });

  it("logs out with only the refresh cookie and revokes the token", async () => {
    const user = await createUserAndLogin();
    const cookie = `refreshToken=${user.refreshToken}`;

    const logout = await request(app)
      .post(`${BASE}/auth/logout`)
      .set("Cookie", cookie)
      .set(CSRF_HEADERS);
    expect(logout.status).toBe(204);

    const refresh = await request(app)
      .post(`${BASE}/auth/refresh`)
      .set("Cookie", cookie)
      .set(CSRF_HEADERS);
    expect(refresh.status).toBe(401);
  });

  it("updates the profile and rejects a duplicate email", async () => {
    const user = await createUserAndLogin();
    const other = await createUserAndLogin();

    const updated = await request(app)
      .put(`${BASE}/users/me`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Sahrul Updated", email: user.email });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe("Sahrul Updated");

    const duplicate = await request(app)
      .put(`${BASE}/users/me`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Sahrul", email: other.email });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe("DUPLICATE_EMAIL");
  });

  it("changes the password and revokes all refresh tokens", async () => {
    const user = await createUserAndLogin();

    const wrong = await request(app)
      .patch(`${BASE}/users/me/password`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ current_password: "WrongPassword123", new_password: "NewStrongPassword456" });
    expect(wrong.status).toBe(401);

    const same = await request(app)
      .patch(`${BASE}/users/me/password`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ current_password: user.password, new_password: user.password });
    expect(same.status).toBe(422);

    const changed = await request(app)
      .patch(`${BASE}/users/me/password`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ current_password: user.password, new_password: "NewStrongPassword456" });
    expect(changed.status).toBe(200);

    const oldLogin = await request(app)
      .post(`${BASE}/auth/login`)
      .send({ email: user.email, password: user.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post(`${BASE}/auth/login`)
      .send({ email: user.email, password: "NewStrongPassword456" });
    expect(newLogin.status).toBe(200);
  });
});
