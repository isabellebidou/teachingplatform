import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { Responses } from "openai/resources/responses/responses";
import { buildApp, USER_ID } from "../security/setup.js";

process.env.OPENAI_KEY = "test-openai-key";

const { default: User } = await import("../../models/User.js");
const { default: Script } = await import("../../models/Script.js");
const { default: Audio } = await import("../../models/Audio.js");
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
    for (const field of ["aiUsage", "recordingUsage"]) {
      const day = filter[`${field}.day`];
      const count = filter[`${field}.count`];
      if (day && record[field]?.day === day.$ne) return { modifiedCount: 0 };
      if (count && !(record[field]?.count < count.$lt)) return { modifiedCount: 0 };

      if (update[field]) record[field] = { ...update[field] };
      const step = update.$inc?.[`${field}.count`];
      if (step) record[field].count += step;
    }
    return { modifiedCount: 1 };
  });
  t.mock.method(User, "findByIdAndUpdate", async () => ({}));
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
function stubRecording(t, stored = 0) {
  t.mock.method(Script, "findById", async () => ({ sentence: "Hello." }));
  t.mock.method(Audio, "countDocuments", async () => stored);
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

test("students cannot store more than 10 recordings", async (t) => {
  const user = fakeUser(t);
  const elevenLabs = stubRecording(t, 10);
  const res = await record("student").expect(429);
  assert.equal(res.body.limit, "stored");
  assert.equal(user.recordingUsage, undefined);
  assert.equal(elevenLabs.mock.callCount(), 0);
});

test("deleting frees a slot, whatever the old lifetime counter says", async (t) => {
  fakeUser(t, { numberOfRecordings: 50 });
  const elevenLabs = stubRecording(t, 9);
  await record("student").expect(500);
  assert.equal(elevenLabs.mock.callCount(), 1);
});

test("students are limited to 10 uploads a day, even after deleting", async (t) => {
  fakeUser(t, { recordingUsage: { day: today(), count: 10 } });
  const elevenLabs = stubRecording(t, 0);
  const res = await record("student").expect(429);
  assert.equal(res.body.limit, "daily");
  assert.equal(elevenLabs.mock.callCount(), 0);
});

test("a failed transcription gives the daily slot back", async (t) => {
  const user = fakeUser(t, { recordingUsage: { day: today(), count: 9 } });
  stubRecording(t);
  await record("student").expect(500);
  assert.equal(user.recordingUsage.count, 9);
});

test("admins have no recording or size limit", async (t) => {
  fakeUser(t, { recordingUsage: { day: today(), count: 50 } });
  const elevenLabs = stubRecording(t, 50);
  await record("admin", 250001).expect(500);
  await record("student", 250001).expect(403);
  assert.equal(elevenLabs.mock.callCount(), 1);
});
