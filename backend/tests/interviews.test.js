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

describe("interviews", () => {
  it("creates an interview, converts to UTC, and marks calendar not connected", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);

    const res = await createInterview(user.token, application.id);
    expect(res.status).toBe(201);
    expect(res.body.data.interview_date).toBe("2026-12-05T02:00:00.000Z");
    expect(res.body.data.timezone).toBe("Asia/Jakarta");
    expect(res.body.data.duration_minutes).toBe(60);
    expect(res.body.data.calendar_sync_status).toBe("not_connected");
  });

  it("validates timezone, offset consistency, duration, and URLs", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);

    const cases = [
      { timezone: "UTC" },
      { timezone: "Mars/Base" },
      { duration_minutes: 14 },
      { duration_minutes: 1441 },
      { interview_date: "2026-12-05 09:00:00" },
      { interview_date: "2026-12-05T09:00:00+07:00", timezone: "UTC" },
      { meeting_url: "not-a-url" },
    ];

    for (const overrides of cases) {
      const res = await createInterview(user.token, application.id, overrides);
      expect(res.status, JSON.stringify(overrides)).toBe(422);
    }
  });

  it("rejects creating an interview for another user's application", async () => {
    const owner = await createUserAndLogin();
    const other = await createUserAndLogin();
    const application = await createApplication(owner.token);

    const res = await createInterview(other.token, application.id);
    expect(res.status).toBe(404);
  });

  it("lists interviews with ownership, filters, sorting, and pagination", async () => {
    const user = await createUserAndLogin();
    const other = await createUserAndLogin();
    const application = await createApplication(user.token);
    const secondApplication = await createApplication(user.token, {
      company_name: "Tokopedia",
    });
    await createApplication(other.token);

    await createInterview(user.token, application.id, {
      interview_date: "2026-12-05T09:00:00+07:00",
    });
    await createInterview(user.token, application.id, {
      interview_date: "2026-12-03T09:00:00+07:00",
    });
    await createInterview(user.token, secondApplication.id, {
      interview_date: "2026-12-04T09:00:00+07:00",
    });

    const all = await request(app)
      .get(`${BASE}/interviews`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(all.status).toBe(200);
    expect(all.body.meta.totalItems).toBe(3);
    expect(all.body.data.map((item) => item.interview_date)).toEqual([
      "2026-12-03T02:00:00.000Z",
      "2026-12-04T02:00:00.000Z",
      "2026-12-05T02:00:00.000Z",
    ]);

    const filtered = await request(app)
      .get(`${BASE}/interviews?application_id=${secondApplication.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].application_id).toBe(secondApplication.id);

    const page = await request(app)
      .get(`${BASE}/interviews?page=2&limit=2`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta.totalPages).toBe(2);

    const otherList = await request(app)
      .get(`${BASE}/interviews`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(otherList.body.data).toHaveLength(0);

    const invalid = await request(app)
      .get(`${BASE}/interviews?limit=101`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(invalid.status).toBe(422);
  });

  it("gets, updates, and deletes an interview without changing application", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    const secondApplication = await createApplication(user.token, {
      company_name: "Tokopedia",
    });
    const created = await createInterview(user.token, application.id);
    const id = created.body.data.id;

    const detail = await request(app)
      .get(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(detail.status).toBe(200);

    const updated = await request(app)
      .put(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send(
        interviewPayload(application.id, {
          interview_date: "2026-12-06T10:00:00+07:00",
          interview_type: "On-site",
          notes: "Bring CV",
        })
      );
    expect(updated.status).toBe(200);
    expect(updated.body.data.interview_date).toBe("2026-12-06T03:00:00.000Z");
    expect(updated.body.data.interview_type).toBe("On-site");

    const moved = await request(app)
      .put(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send(interviewPayload(secondApplication.id));
    expect(moved.status).toBe(422);
    expect(moved.body.errors[0].field).toBe("application_id");

    const deleted = await request(app)
      .delete(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);

    const missing = await request(app)
      .get(`${BASE}/interviews/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(missing.status).toBe(404);
  });

  it("isolates interviews by owner", async () => {
    const owner = await createUserAndLogin();
    const other = await createUserAndLogin();
    const application = await createApplication(owner.token);
    const created = await createInterview(owner.token, application.id);
    const id = created.body.data.id;

    for (const res of await Promise.all([
      request(app).get(`${BASE}/interviews/${id}`).set("Authorization", `Bearer ${other.token}`),
      request(app)
        .put(`${BASE}/interviews/${id}`)
        .set("Authorization", `Bearer ${other.token}`)
        .send(interviewPayload(application.id)),
      request(app)
        .delete(`${BASE}/interviews/${id}`)
        .set("Authorization", `Bearer ${other.token}`),
    ])) {
      expect(res.status).toBe(404);
    }
  });
});
