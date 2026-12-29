import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, NOT_ADMINS, OTHER_ID } from "./setup.js";

const { default: UserData } = await import("../../models/UserData.js");
const { default: Reading } = await import("../../models/Reading.js");
await import("../../models/Document.js");
const { default: userDataRoutes } = await import("../../routes/userDataRoutes.js");
const { default: readingRoutes } = await import("../../routes/readingRoutes.js");

const routes = (app) => {
  userDataRoutes(app);
  readingRoutes(app);
};

const URLS = [
  `/api/user_data/${OTHER_ID}`,
  `/api/user_data/name/${OTHER_ID}`,
  `/api/readings/${OTHER_ID}`,
];

test("S5: only admins can read data by user id", async (t) => {
  const calls = [
    t.mock.method(UserData, "find", async () => []),
    t.mock.method(UserData, "findOne", async () => ({})),
    t.mock.method(Reading, "find", async () => []),
  ];

  for (const url of URLS) {
    await request(buildApp(routes)).get(url).expect(401);
    for (const type of NOT_ADMINS) {
      await request(buildApp(routes, type)).get(url).expect(403);
    }
  }
  assert.equal(calls.reduce((sum, call) => sum + call.mock.callCount(), 0), 0);

  for (const url of URLS) {
    await request(buildApp(routes, "admin")).get(url).expect(200);
  }
});
