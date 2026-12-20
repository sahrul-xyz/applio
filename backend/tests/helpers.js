import request from "supertest";
import app from "../src/app.js";
import { sequelize } from "../src/models/index.js";

export { app, request, sequelize };

export const CSRF_HEADERS = {
  Origin: "http://localhost:5173",
  "X-Requested-With": "XMLHttpRequest",
};

export function extractRefreshCookie(res) {
  const cookies = res.headers["set-cookie"] ?? [];
  const cookie = cookies.find((value) => value.startsWith("refreshToken="));
  return cookie?.match(/^refreshToken=([^;]+)/)?.[1] ?? null;
}

export async function resetDatabase() {
  const tables = [
    "refresh_tokens",
    "application_status_history",
    "interviews",
    "notes",
    "google_calendar_connections",
    "oauth_states",
    "applications",
    "users",
  ];
  await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const table of tables) {
    await sequelize.query(`TRUNCATE TABLE \`${table}\``);
  }
  await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
}

let counter = 0;

export async function createUserAndLogin(overrides = {}) {
  counter += 1;
  const email = overrides.email ?? `user${Date.now()}-${counter}@example.com`;
  const password = overrides.password ?? "StrongPassword123";

  await request(app)
    .post("/api/v1/auth/register")
    .send({ name: overrides.name ?? "Test User", email, password })
    .expect(201);

  const login = await request(app)
    .post("/api/v1/auth/login")
    .send({ email, password })
    .expect(200);

  return {
    email,
    password,
    userId: login.body.data.user.id,
    token: login.body.data.accessToken,
    refreshToken: extractRefreshCookie(login),
  };
}

export function validApplication(overrides = {}) {
  return {
    company_name: "Google",
    job_position: "Frontend Developer Intern",
    job_type: "Internship",
    location: "Jakarta",
    salary_min: 2000000,
    salary_max: 4000000,
    application_date: "2026-12-01",
    job_url: "https://example.com/jobs/123",
    description: "Frontend development internship.",
    ...overrides,
  };
}
