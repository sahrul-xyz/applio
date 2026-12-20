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

async function createApplication(token) {
  const res = await request(app)
    .post(`${BASE}/applications`)
    .set("Authorization", `Bearer ${token}`)
    .send(validApplication());
  return res.body.data;
}

describe("notes", () => {
  it("creates and lists notes with pagination", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);

    for (const content of ["First note", "Second note", "Third note"]) {
      const res = await request(app)
        .post(`${BASE}/applications/${application.id}/notes`)
        .set("Authorization", `Bearer ${user.token}`)
        .send({ content });
      expect(res.status).toBe(201);
      expect(res.body.data.application_id).toBe(application.id);
    }

    const page = await request(app)
      .get(`${BASE}/applications/${application.id}/notes?page=1&limit=2`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(page.status).toBe(200);
    expect(page.body.data).toHaveLength(2);
    expect(page.body.meta).toEqual({
      currentPage: 1,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
    });
    expect(page.body.data[0].content).toBe("Third note");
  });

  it("validates note content", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);

    const res = await request(app)
      .post(`${BASE}/applications/${application.id}/notes`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ content: "   " });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("gets, updates, and deletes a note", async () => {
    const user = await createUserAndLogin();
    const application = await createApplication(user.token);
    const created = await request(app)
      .post(`${BASE}/applications/${application.id}/notes`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ content: "Prepare portfolio" });

    const id = created.body.data.id;
    const detail = await request(app)
      .get(`${BASE}/notes/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(detail.status).toBe(200);

    const updated = await request(app)
      .put(`${BASE}/notes/${id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ content: "Updated note" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.content).toBe("Updated note");

    const deleted = await request(app)
      .delete(`${BASE}/notes/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleted.status).toBe(204);

    const missing = await request(app)
      .get(`${BASE}/notes/${id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(missing.status).toBe(404);
  });

  it("isolates notes and applications by owner", async () => {
    const owner = await createUserAndLogin();
    const other = await createUserAndLogin();
    const application = await createApplication(owner.token);
    const created = await request(app)
      .post(`${BASE}/applications/${application.id}/notes`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ content: "Private note" });
    const noteId = created.body.data.id;

    const listOther = await request(app)
      .get(`${BASE}/applications/${application.id}/notes`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(listOther.status).toBe(404);

    const createOther = await request(app)
      .post(`${BASE}/applications/${application.id}/notes`)
      .set("Authorization", `Bearer ${other.token}`)
      .send({ content: "Hijack" });
    expect(createOther.status).toBe(404);

    for (const res of await Promise.all([
      request(app).get(`${BASE}/notes/${noteId}`).set("Authorization", `Bearer ${other.token}`),
      request(app)
        .put(`${BASE}/notes/${noteId}`)
        .set("Authorization", `Bearer ${other.token}`)
        .send({ content: "Hijack" }),
      request(app)
        .delete(`${BASE}/notes/${noteId}`)
        .set("Authorization", `Bearer ${other.token}`),
    ])) {
      expect(res.status).toBe(404);
    }
  });
});
