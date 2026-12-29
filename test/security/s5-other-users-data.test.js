import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, NOT_ADMINS, OTHER_ID } from "./setup.js";

const { default: UserData } = await import("../../models/UserData.js");
const { default: userDataRoutes } = await import("../../routes/userDataRoutes.js");

const URLS = [
  `/api/user_data/${OTHER_ID}`,
  `/api/user_data/name/${OTHER_ID}`,
];

test("S5: only admins can read data by user id", async (t) => {
  const calls = [
    t.mock.method(UserData, "find", async () => []),
    t.mock.method(UserData, "findOne", async () => ({})),
  ];

  for (const url of URLS) {
    await request(buildApp(userDataRoutes)).get(url).expect(401);
    for (const type of NOT_ADMINS) {
      await request(buildApp(userDataRoutes, type)).get(url).expect(403);
    }
  }
  assert.equal(calls.reduce((sum, call) => sum + call.mock.callCount(), 0), 0);

  for (const url of URLS) {
    await request(buildApp(userDataRoutes, "admin")).get(url).expect(200);
  }
});
