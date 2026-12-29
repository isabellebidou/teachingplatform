import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, NOT_ADMINS, OTHER_ID } from "./setup.js";

const { default: User } = await import("../../models/User.js");
const { default: usersRoutes } = await import("../../routes/usersRoutes.js");

test("S1: only admins reach admin routes", async (t) => {
  const list = t.mock.method(User, "aggregate", async () => []);
  const update = t.mock.method(User, "findByIdAndUpdate", async () => ({}));

  await request(buildApp(usersRoutes)).get("/api/users_all").expect(401);

  for (const type of NOT_ADMINS) {
    const app = buildApp(usersRoutes, type);
    await request(app).get("/api/users_all").expect(403);
    await request(app)
      .put(`/api/users/${OTHER_ID}`)
      .send({ type: "admin" })
      .expect(403);
  }
  assert.equal(list.mock.callCount() + update.mock.callCount(), 0);

  await request(buildApp(usersRoutes, "admin")).get("/api/users_all").expect(200);
});
