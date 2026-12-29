import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { Responses } from "openai/resources/responses/responses";
import { buildApp } from "../security/setup.js";

process.env.OPENAI_KEY = "test-openai-key";

const { default: keys } = await import("../../config/keys.js");
const { default: feedbackRoutes } = await import("../../routes/feedbackRoutes.js");

const URL = "/api/feedback";
const reply = (text) => ({ output: [{ content: [{ text }] }] });
// admin has no usage limit, so these tests need no database
const app = () => buildApp(feedbackRoutes, "admin");

test("B2: production config exposes the OpenAI key as openaiKey", () => {
  assert.equal(keys.openaiKey, "test-openai-key");
});

test("B1: the submitted text reaches the model", async (t) => {
  const result = { score: 3, errors: [], suggestion: "ok" };
  const openai = t.mock.method(Responses.prototype, "create", async () =>
    reply(JSON.stringify(result)),
  );

  const res = await request(app()).post(URL).send({ text: "She go home." }).timeout(2000).expect(200);

  const { input } = openai.mock.calls[0].arguments[0];
  assert.deepEqual(input.at(-1), { role: "user", content: "She go home." });
  assert.equal(res.body.score, 3);
});

test("bad or too long text is rejected before calling OpenAI", async (t) => {
  const openai = t.mock.method(Responses.prototype, "create", async () => reply("{}"));

  for (const text of [undefined, "", "   ", 42, ["a"], "a".repeat(2001)]) {
    await request(app()).post(URL).send({ text }).timeout(2000).expect(400);
  }
  assert.equal(openai.mock.callCount(), 0);
});

test("an OpenAI failure returns an error, not invented feedback", async (t) => {
  const openai = t.mock.method(Responses.prototype, "create", async () => {
    throw new Error("boom");
  });
  t.mock.method(console, "error", () => {});

  await request(app()).post(URL).send({ text: "Hello." }).timeout(2000).expect(502);

  openai.mock.mockImplementation(async () => reply("not json"));
  await request(app()).post(URL).send({ text: "Hello." }).timeout(2000).expect(502);
});

test("a missing OpenAI key returns an error", async (t) => {
  t.mock.method(console, "error", () => {});
  const key = keys.openaiKey;
  keys.openaiKey = undefined;
  t.after(() => (keys.openaiKey = key));

  await request(app()).post(URL).send({ text: "Hello." }).timeout(2000).expect(503);
});
