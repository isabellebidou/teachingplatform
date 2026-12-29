import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { Responses } from "openai/resources/responses/responses";
import { buildApp, USER_ID } from "../security/setup.js";

process.env.OPENAI_KEY = "test-openai-key";

const { default: User } = await import("../../models/User.js");
const { default: Script } = await import("../../models/Script.js");
await import("../../models/Audio.js");
const { default: feedbackRoutes } = await import("../../routes/feedbackRoutes.js");
const { default: exerciceRoutes } = await import("../../routes/exerciceRoutes.js");
const { default: audioRoutes } = await import("../../routes/audioRoutes.js");

const routes = (app) => {
  feedbackRoutes(app);
  exerciceRoutes(app);
};
const today = () => new Date().toISOString().slice(0, 10);

// In-memory stand-in for one user record, for the filters the app uses.
function fakeUser(t, record = {}) {
  t.mock.method(User, "updateOne", async (filter, update) => {
    const { day, count } = record.aiUsage ?? {};
    const dayFilter = filter["aiUsage.day"];
    const countFilter = filter["aiUsage.count"];
    const recordings = filter.numberOfRecordings;
    const refused =
      (dayFilter && day === dayFilter.$ne) ||
      (countFilter && !(count < countFilter.$lt)) ||
      (recordings && record.numberOfRecordings >= recordings.$not.$gte);
    if (refused) return { modifiedCount: 0 };

    if (update.aiUsage) record.aiUsage = { ...update.aiUsage };
    if (update.$inc?.["aiUsage.count"]) record.aiUsage.count += 1;
    if (update.$inc?.numberOfRecordings) {
      record.numberOfRecordings =
        (record.numberOfRecordings ?? 0) + update.$inc.numberOfRecordings;
    }
    return { modifiedCount: 1 };
  });
  return record;
}

const stubOpenAI = (t) =>
  t.mock.method(Responses.prototype, "create", async () => ({
    output: [{ content: [{ text: '{"score":3,"errors":[],"suggestion":"ok"}' }] }],
  }));

const feedback = (type, text = "Hello.") =>
  request(buildApp(routes, type)).post("/api/feedback").send({ text });

for (const [type, limit] of [["guest", 5], ["mystery", 5], ["student", 30], ["teacher", 30]]) {
  test(`${type} gets ${limit} OpenAI requests a day`, async (t) => {
    fakeUser(t);
    const openai = stubOpenAI(t);

    for (let i = 0; i < limit; i += 1) await feedback(type).expect(200);
    await feedback(type).expect(429);
    await request(buildApp(routes, type))
      .post("/api/exercice")
      .send({ selectedTopic: {} })
      .expect(429);
    assert.equal(openai.mock.callCount(), limit);
  });
}

test("admin has no daily limit", async (t) => {
  fakeUser(t, { aiUsage: { day: today(), count: 1000 } });
  stubOpenAI(t);
  await feedback("admin").expect(200);
});

test("the daily count starts again the next day", async (t) => {
  const user = fakeUser(t, { aiUsage: { day: "2000-01-01", count: 5 } });
  stubOpenAI(t);
  await feedback("guest").expect(200);
  assert.deepEqual(user.aiUsage, { day: today(), count: 1 });
});

test("invalid text does not use up the allowance", async (t) => {
  const user = fakeUser(t);
  await feedback("guest", "").expect(400);
  assert.equal(user.aiUsage, undefined);
});

// ---------------- recordings (ElevenLabs) ----------------

const record = (type, bytes = 100) =>
  request(buildApp(audioRoutes, type))
    .post("/api/audio")
    .field("scriptId", USER_ID)
    .attach("audio", Buffer.alloc(bytes), "recording.webm")
    .timeout(5000);

// Transcription is made to fail: enough to see whether it was called at all.
function stubRecording(t) {
  t.mock.method(Script, "findById", async () => ({ sentence: "Hello." }));
  t.mock.method(S3Client.prototype, "send", async () => ({}));
  return t.mock.method(globalThis, "fetch", async () => new Response("no", { status: 500 }));
}

test("guests cannot send recordings", async (t) => {
  fakeUser(t);
  const elevenLabs = stubRecording(t);
  await record("guest").expect(403);
  await record("mystery").expect(403);
  assert.equal(elevenLabs.mock.callCount(), 0);
});

test("students are refused their 11th recording", async (t) => {
  fakeUser(t, { numberOfRecordings: 10 });
  const elevenLabs = stubRecording(t);
  await record("student").expect(429);
  assert.equal(elevenLabs.mock.callCount(), 0);
});

test("a failed transcription gives the recording slot back", async (t) => {
  const user = fakeUser(t, { numberOfRecordings: 9 });
  const elevenLabs = stubRecording(t);
  await record("student").expect(500);
  assert.equal(elevenLabs.mock.callCount(), 1);
  assert.equal(user.numberOfRecordings, 9);
});

test("the size limit applies to students but not to admins", async (t) => {
  fakeUser(t, { numberOfRecordings: 50 });
  const elevenLabs = stubRecording(t);
  await record("student", 250001).expect(403);
  await record("admin", 250001).expect(500);
  assert.equal(elevenLabs.mock.callCount(), 1);
});
