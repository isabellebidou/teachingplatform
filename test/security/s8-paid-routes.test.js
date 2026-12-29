import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { Responses } from "openai/resources/responses/responses";
import { buildApp } from "./setup.js";

process.env.OPENAI_KEY = "test-openai-key";

const { default: feedbackRoutes } = await import("../../routes/feedbackRoutes.js");
const { default: exerciceRoutes } = await import("../../routes/exerciceRoutes.js");

const routes = (app) => {
  feedbackRoutes(app);
  exerciceRoutes(app);
};

test("S8: signed-out callers cannot reach paid AI routes", async (t) => {
  const openai = t.mock.method(Responses.prototype, "create", async () => ({}));
  const app = buildApp(routes);

  await request(app).post("/api/feedback").send({ text: "I goes." }).timeout(2000).expect(401);
  await request(app).post("/api/exercice").send({ selectedTopic: {} }).timeout(2000).expect(401);
  assert.equal(openai.mock.callCount(), 0);
});
