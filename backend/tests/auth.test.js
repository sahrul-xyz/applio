import { beforeEach, afterAll, describe, expect, it } from "vitest";
import {
  app,
  request,
  sequelize,
  CSRF_HEADERS,
  extractSessionCookie,
  resetDatabase,
  createUserAndLogin,
} from "./helpers.js";
import { User } from "../src/models/index.js";

const BASE = "/api/v1";

beforeEach(resetDatabase);
afterAll(async () => {
  await sequelize.close();
});

describe("auth", () => {
  it("signs up a user, normalizes email, and rejects duplicates", async () => {
    const payload = {
      name: "Sahrul",
      email: "Sahrul@Example.com",
      password: "StrongPassword123",
    };

    const created = await request(app)
      .post(`${BASE}/auth/sign-up/email`)
      .set(CSRF_HEADERS)
      .send(payload);
    expect(created.status).toBe(200);
    expect(created.body.user.email).toBe("sahrul@example.com");
    expect(created.body.user.password).toBeUndefined();

    const duplicate = await request(app)
      .post(`${BASE}/auth/sign-up/email`)
      .set(CSRF_HEADERS)
      .send({ ...payload, email: "sahrul@example.com" });
    expect(duplicate.status).toBeGreaterThanOrEqual(400);
    expect(duplicate.status).toBeLessThan(500);
    expect(await User.count()).toBe(1);
  });

  it("logs in with session cookie and rejects wrong credentials", async () => {
    const { email, password } = await createUserAndLogin();

    const login = await request(app)
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email, password });
    expect(login.status).toBe(200);
    const cookie = extractSessionCookie(login);
    expect(cookie).not.toBeNull();
    expect(login.headers["set-cookie"].join(";")).toContain("HttpOnly");
    expect(login.headers["set-cookie"].join(";")).toMatch(/SameSite=None/i);
    expect(login.headers["set-cookie"].join(";")).toContain("Secure");

    const wrong = await request(app)
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email, password: "WrongPassword123" });
    expect(wrong.status).toBe(401);
  });

  it("requires a valid session for /auth/me and returns user without password", async () => {
    const user = await createUserAndLogin();

    const missing = await request(app).get(`${BASE}/auth/me`);
    expect(missing.status).toBe(401);
    expect(missing.body.code).toBe("UNAUTHORIZED");

    const invalid = await request(app)
      .get(`${BASE}/auth/me`)
      .set("Authorization", "Bearer invalid.token.value");
    expect(invalid.status).toBe(401);

    const res = await request(app)
      .get(`${BASE}/auth/me`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(user.userId);
    expect(res.body.data.email).toBe(user.email);
    expect(res.body.data.password).toBeUndefined();
    expect(res.body.data.has_password).toBe(true);
  });

  it("signs out and invalidates the session", async () => {
    const user = await createUserAndLogin();

    const logout = await request(app)
      .post(`${BASE}/auth/sign-out`)
      .set("Authorization", `Bearer ${user.token}`)
      .set(CSRF_HEADERS)
      .send({});
    expect(logout.status).toBe(200);

    const me = await request(app)
      .get(`${BASE}/auth/me`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(me.status).toBe(401);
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

  it("updates about, interests, education, and skills without clobbering on name/email updates", async () => {
    const user = await createUserAndLogin();

    const updated = await request(app)
      .put(`${BASE}/users/me`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({
        name: "Sahrul",
        email: user.email,
        about: "CS student building web products.",
        interests: ["UI/UX Design", "Web Development"],
        education: {
          school: "Cakrawala University",
          degree: "S1 Ilmu Komputer",
          period: "2025 – Sekarang",
        },
        skills: ["React", "Node.js"],
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.about).toBe("CS student building web products.");
    expect(updated.body.data.interests).toEqual(["UI/UX Design", "Web Development"]);
    expect(updated.body.data.education).toEqual({
      school: "Cakrawala University",
      degree: "S1 Ilmu Komputer",
      period: "2025 – Sekarang",
    });
    expect(updated.body.data.skills).toEqual(["React", "Node.js"]);

    const partial = await request(app)
      .put(`${BASE}/users/me`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Sahrul Renamed", email: user.email });
    expect(partial.status).toBe(200);
    expect(partial.body.data.name).toBe("Sahrul Renamed");
    expect(partial.body.data.about).toBe("CS student building web products.");
    expect(partial.body.data.skills).toEqual(["React", "Node.js"]);
  });

  it("changes the password through Better Auth", async () => {
    const user = await createUserAndLogin();

    const wrong = await request(app)
      .patch(`${BASE}/users/me/password`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ current_password: "WrongPassword123", new_password: "NewStrongPassword456" });
    expect(wrong.status).toBe(401);
    expect(wrong.body.code).toBe("UNAUTHORIZED");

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
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email: user.email, password: user.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post(`${BASE}/auth/sign-in/email`)
      .set(CSRF_HEADERS)
      .send({ email: user.email, password: "NewStrongPassword456" });
    expect(newLogin.status).toBe(200);
  });
});
