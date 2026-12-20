import { beforeEach, afterAll, describe, expect, it } from "vitest";
import {
  app,
  request,
  sequelize,
  resetDatabase,
  createUserAndLogin,
  validApplication,
} from "./helpers.js";
import { Application, ApplicationStatusHistory, Interview, Note } from "../src/models/index.js";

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
  return res;
}

describe("applications", () => {
  it("creates an application with initial Wishlist history in a transaction", async () => {
    const user = await createUserAndLogin();
    const res = await createApplication(user.token);

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("Wishlist");
    expect(res.body.data.company_name).toBe("Google");

    const history = await ApplicationStatusHistory.findAll({
      where: { application_id: res.body.data.id },
    });
    expect(history).toHaveLength(1);
    expect(history[0].old_status).toBeNull();
    expect(history[0].new_status).toBe("Wishlist");
  });

  it("validates required fields, salary range, date, and status injection", async () => {
    const user = await createUserAndLogin();

    const missing = await request(app)
      .post(`${BASE}/applications`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ company_name: "" });
    expect(missing.status).toBe(422);

    const badSalary = await createApplication(user.token, { salary_min: 9000, salary_max: 1000 });
    expect(badSalary.status).toBe(422);

    const badDate = await createApplication(user.token, { application_date: "2026-02-31" });
    expect(badDate.status).toBe(422);

    const statusIgnored = await createApplication(user.token, { status: "Offered" });
    expect(statusIgnored.status).toBe(201);
    expect(statusIgnored.body.data.status).toBe("Wishlist");
  });

  it("lists, searches, filters, sorts, and paginates applications", async () => {
    const user = await createUserAndLogin();
    await createApplication(user.token, {
      company_name: "Google",
      job_position: "Frontend Intern",
      job_type: "Internship",
      application_date: "2026-12-01",
    });
    await createApplication(user.token, {
      company_name: "Tokopedia",
      job_position: "Backend Engineer",
      job_type: "Full-time",
      application_date: "2026-12-03",
    });
    await createApplication(user.token, {
      company_name: "Traveloka",
      job_position: "Data Analyst",
      job_type: "Full-time",
      application_date: "2026-12-02",
    });

    const search = await request(app)
      .get(`${BASE}/applications?search=GOOGLE`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(search.status).toBe(200);
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].company_name).toBe("Google");

    const filtered = await request(app)
      .get(`${BASE}/applications?job_type=Full-time`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(2);

    const sorted = await request(app)
      .get(`${BASE}/applications?sortBy=application_date&sortOrder=ASC`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(sorted.body.data.map((item) => item.application_date)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);

    const page = await request(app)
      .get(`${BASE}/applications?page=2&limit=2`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(page.status).toBe(200);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toEqual({
      currentPage: 2,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects invalid list query parameters", async () => {
    const user = await createUserAndLogin();

    for (const query of ["limit=101", "page=0", "sortBy=password", "status=Unknown"]) {
      const res = await request(app)
        .get(`${BASE}/applications?${query}`)
        .set("Authorization", `Bearer ${user.token}`);
      expect(res.status, query).toBe(422);
    }
  });

  it("gets, fully updates, and keeps status unchanged on PUT", async () => {
    const user = await createUserAndLogin();
    const created = await createApplication(user.token);
    const id = created.body.data.id;

    const detail = await request(app)
      .get(`${BASE}/applications/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(detail.status).toBe(200);

    const updated = await request(app)
      .put(`${BASE}/applications/${id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({
        company_name: "Google Updated",
        job_position: "Frontend Engineer",
        job_type: "Full-time",
        application_date: "2026-12-02",
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.company_name).toBe("Google Updated");
    expect(updated.body.data.location).toBeNull();
    expect(updated.body.data.salary_min).toBeNull();
    expect(updated.body.data.status).toBe("Wishlist");
  });

  it("updates status and writes history, but not for the same status", async () => {
    const user = await createUserAndLogin();
    const created = await createApplication(user.token);
    const id = created.body.data.id;

    const first = await request(app)
      .patch(`${BASE}/applications/${id}/status`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ status: "Applied" });
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({
      application_id: id,
      old_status: "Wishlist",
      new_status: "Applied",
    });

    const second = await request(app)
      .patch(`${BASE}/applications/${id}/status`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ status: "Applied" });
    expect(second.status).toBe(200);
    expect(second.body.data.old_status).toBe("Applied");
    expect(second.body.data.new_status).toBe("Applied");

    const history = await request(app)
      .get(`${BASE}/applications/${id}/history`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(history.status).toBe(200);
    expect(history.body.data).toHaveLength(2);
    expect(history.body.data[0].new_status).toBe("Applied");
    expect(history.body.data[1].new_status).toBe("Wishlist");
  });

  it("rejects invalid status updates", async () => {
    const user = await createUserAndLogin();
    const created = await createApplication(user.token);

    const res = await request(app)
      .patch(`${BASE}/applications/${created.body.data.id}/status`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ status: "Screening" });
    expect(res.status).toBe(422);
  });

  it("isolates applications by owner and returns 404 for other users", async () => {
    const owner = await createUserAndLogin();
    const other = await createUserAndLogin();
    const created = await createApplication(owner.token);
    const id = created.body.data.id;

    const requests = [
      request(app).get(`${BASE}/applications/${id}`).set("Authorization", `Bearer ${other.token}`),
      request(app)
        .put(`${BASE}/applications/${id}`)
        .set("Authorization", `Bearer ${other.token}`)
        .send(validApplication()),
      request(app)
        .patch(`${BASE}/applications/${id}/status`)
        .set("Authorization", `Bearer ${other.token}`)
        .send({ status: "Applied" }),
      request(app)
        .get(`${BASE}/applications/${id}/history`)
        .set("Authorization", `Bearer ${other.token}`),
      request(app)
        .delete(`${BASE}/applications/${id}`)
        .set("Authorization", `Bearer ${other.token}`),
    ];

    for (const res of await Promise.all(requests)) {
      expect(res.status).toBe(404);
    }

    const list = await request(app)
      .get(`${BASE}/applications`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(list.body.data).toHaveLength(0);
  });

  it("deletes an application and cascades notes, interviews, and history", async () => {
    const user = await createUserAndLogin();
    const created = await createApplication(user.token);
    const id = created.body.data.id;

    await Note.create({ application_id: id, content: "Prepare portfolio" });
    await Interview.create({
      application_id: id,
      interview_date: new Date("2026-12-05T02:00:00.000Z"),
      interview_type: "Online",
      timezone: "Asia/Jakarta",
    });

    const deleted = await request(app)
      .delete(`${BASE}/applications/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);

    expect(await Application.count()).toBe(0);
    expect(await Note.count()).toBe(0);
    expect(await Interview.count()).toBe(0);
    expect(await ApplicationStatusHistory.count()).toBe(0);
  });

  it("requires authentication", async () => {
    const res = await request(app).get(`${BASE}/applications`);
    expect(res.status).toBe(401);
  });
});
