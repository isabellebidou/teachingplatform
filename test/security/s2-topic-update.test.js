import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, NOT_ADMINS, OTHER_ID } from "./setup.js";

const { default: GrammarTopic } = await import("../../models/GrammarTopic.js");
const { default: topicRoutes } = await import("../../routes/grammarTopicsRoutes.js");

test("S2: only admins can change a grammar topic", async (t) => {
  const update = t.mock.method(GrammarTopic, "findByIdAndUpdate", async () => ({}));
  const url = `/api/grammarTopics/${OTHER_ID}`;

  await request(buildApp(topicRoutes)).put(url).send({}).expect(401);
  for (const type of NOT_ADMINS) {
    await request(buildApp(topicRoutes, type)).put(url).send({}).expect(403);
  }
  assert.equal(update.mock.callCount(), 0);

  await request(buildApp(topicRoutes, "admin")).put(url).send({}).expect(200);
});
