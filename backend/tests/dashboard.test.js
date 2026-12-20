import { beforeEach, afterAll, describe, expect, it } from "vitest";
import {
  app,
  request,
  sequelize,
  resetDatabase,
  createUserAndLogin,
  validApplication,
} from "./helpers.js";

const BASE = "/api/v1";

beforeEach(resetDatabase);
afterAll(async () => {
  await sequelize.close();
});

async function createApplication(token, overrides = {}) {
  const res = await request(app)
    .post(`${BASE}/applications`)
    .set("Authorization", `Bearer ${token}`)
    .send(validApplication(overrides));
  expect(res.status).toBe(201);
  return res.body.data;
}

async function setStatus(token, id, status) {
  const res = await request(app)
    .patch(`${BASE}/applications/${id}/status`)
    .set("Authorization", `Bearer ${token}`)
    .send({ status });
  expect(res.status).toBe(200);
}

async function createInterview(token, applicationId, date) {
  const res = await request(app)
    .post(`${BASE}/interviews`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      application_id: applicationId,
      interview_date: date,
      timezone: "Asia/Jakarta",
      interview_type: "Online",
    });
  expect(res.status).toBe(201);
  return res.body.data;
}

describe("dashboard", () => {
  it("returns zeroed summary and full status distribution when empty", async () => {
    const user = await createUserAndLogin();

    const summary = await request(app)
      .get(`${BASE}/dashboard/summary`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data).toEqual({
      total_applications: 0,
      active_applications: 0,
      total_interviews: 0,
      total_offers: 0,
      total_rejections: 0,
    });

    const distribution = await request(app)
      .get(`${BASE}/dashboard/status-distribution`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(distribution.status).toBe(200);
    expect(distribution.body.data.total).toBe(0);
    expect(distribution.body.data.distribution).toEqual([
      { status: "Wishlist", count: 0, percentage: 0 },
      { status: "Applied", count: 0, percentage: 0 },
      { status: "Interview", count: 0, percentage: 0 },
      { status: "Offered", count: 0, percentage: 0 },
      { status: "Rejected", count: 0, percentage: 0 },
    ]);

    const upcoming = await request(app)
      .get(`${BASE}/dashboard/upcoming-interviews`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(upcoming.status).toBe(200);
    expect(upcoming.body.data).toEqual([]);
  });

  it("computes summary and status distribution from user data only", async () => {
    const user = await createUserAndLogin();
    const other = await createUserAndLogin();

    const wishlist = await createApplication(user.token);
    const applied = await createApplication(user.token, { company_name: "A" });
    const interview = await createApplication(user.token, { company_name: "B" });
    const offered = await createApplication(user.token, { company_name: "C" });
    const rejected = await createApplication(user.token, { company_name: "D" });
    await setStatus(user.token, applied.id, "Applied");
    await setStatus(user.token, interview.id, "Interview");
    await setStatus(user.token, offered.id, "Offered");
    await setStatus(user.token, rejected.id, "Rejected");

    const otherApp = await createApplication(other.token, { company_name: "Other" });
    await setStatus(other.token, otherApp.id, "Offered");
    await createInterview(other.token, otherApp.id, "2099-01-01T09:00:00+07:00");

    await createInterview(user.token, wishlist.id, "2020-01-01T09:00:00+07:00");
    await createInterview(user.token, interview.id, "2099-02-01T09:00:00+07:00");

    const summary = await request(app)
      .get(`${BASE}/dashboard/summary`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(summary.body.data).toEqual({
      total_applications: 5,
      active_applications: 3,
      total_interviews: 2,
      total_offers: 1,
      total_rejections: 1,
    });

    const distribution = await request(app)
      .get(`${BASE}/dashboard/status-distribution`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(distribution.body.data).toEqual({
      total: 5,
      distribution: [
        { status: "Wishlist", count: 1, percentage: 20 },
        { status: "Applied", count: 1, percentage: 20 },
        { status: "Interview", count: 1, percentage: 20 },
        { status: "Offered", count: 1, percentage: 20 },
        { status: "Rejected", count: 1, percentage: 20 },
      ],
    });

    const otherSummary = await request(app)
      .get(`${BASE}/dashboard/summary`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(otherSummary.body.data.total_applications).toBe(1);
    expect(otherSummary.body.data.total_interviews).toBe(1);
  });

  it("rounds distribution percentages to two decimals", async () => {
    const user = await createUserAndLogin();
    await createApplication(user.token, { company_name: "A" });
    await createApplication(user.token, { company_name: "B" });
    const third = await createApplication(user.token, { company_name: "C" });
    await setStatus(user.token, third.id, "Offered");

    const res = await request(app)
      .get(`${BASE}/dashboard/status-distribution`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(res.body.data.distribution).toEqual([
      { status: "Wishlist", count: 2, percentage: 66.67 },
      { status: "Applied", count: 0, percentage: 0 },
      { status: "Interview", count: 0, percentage: 0 },
      { status: "Offered", count: 1, percentage: 33.33 },
      { status: "Rejected", count: 0, percentage: 0 },
    ]);
  });

  it("returns upcoming interviews sorted ascending with limit and application info", async () => {
    const user = await createUserAndLogin();
    const other = await createUserAndLogin();
    const google = await createApplication(user.token, {
      company_name: "Google",
      job_position: "Frontend Intern",
    });
    const tokopedia = await createApplication(user.token, {
      company_name: "Tokopedia",
      job_position: "Backend Engineer",
    });
    const otherApp = await createApplication(other.token, { company_name: "Other" });

    await createInterview(user.token, google.id, "2020-01-01T09:00:00+07:00");
    await createInterview(user.token, google.id, "2099-03-01T09:00:00+07:00");
    await createInterview(user.token, tokopedia.id, "2099-02-01T09:00:00+07:00");
    await createInterview(other.token, otherApp.id, "2099-01-01T09:00:00+07:00");

    const res = await request(app)
      .get(`${BASE}/dashboard/upcoming-interviews`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((item) => item.company_name)).toEqual(["Tokopedia", "Google"]);
    expect(res.body.data[0]).toMatchObject({
      application_id: tokopedia.id,
      job_position: "Backend Engineer",
      interview_date: "2099-02-01T02:00:00.000Z",
      duration_minutes: 60,
      timezone: "Asia/Jakarta",
      interview_type: "Online",
      calendar_sync_status: "not_connected",
    });

    const limited = await request(app)
      .get(`${BASE}/dashboard/upcoming-interviews?limit=1`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(limited.body.data).toHaveLength(1);
    expect(limited.body.data[0].company_name).toBe("Tokopedia");
  });

  it("validates upcoming interviews limit and requires auth", async () => {
    const user = await createUserAndLogin();

    for (const query of ["limit=0", "limit=51", "limit=abc"]) {
      const res = await request(app)
        .get(`${BASE}/dashboard/upcoming-interviews?${query}`)
        .set("Authorization", `Bearer ${user.token}`);
      expect(res.status, query).toBe(422);
    }

    const unauth = await request(app).get(`${BASE}/dashboard/summary`);
    expect(unauth.status).toBe(401);
  });
});
