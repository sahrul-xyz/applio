import request from "supertest";
import app from "../src/app.js";
import { sequelize } from "../src/models/index.js";

export { app, request, sequelize };

export const CSRF_HEADERS = {
  Origin: "http://localhost:5173",
  "X-Requested-With": "XMLHttpRequest",
};

export function extractSessionCookie(res) {
  const cookies = res.headers["set-cookie"] ?? [];
  const raw = cookies.find((value) => value.includes("session_token="));
  if (!raw) return null;
  const match = raw.match(/^([^=]+)=([^;]+)/);
  if (!match) return null;
  return { name: match[1], value: match[2] };
}

export async function resetDatabase() {
  const tables = [
    "verifications",
    "sessions",
    "accounts",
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
    .post("/api/v1/auth/sign-up/email")
    .set(CSRF_HEADERS)
    .send({ name: overrides.name ?? "Test User", email, password })
    .expect(200);

  const login = await request(app)
    .post("/api/v1/auth/sign-in/email")
    .set(CSRF_HEADERS)
    .send({ email, password })
    .expect(200);

  const cookie = extractSessionCookie(login);
  return {
    email,
    password,
    userId: Number(login.body.user.id),
    token: cookie?.value,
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
