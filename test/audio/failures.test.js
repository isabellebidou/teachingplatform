import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { buildApp, USER_ID } from "../security/setup.js";

await import("../../models/User.js");
const { default: Script } = await import("../../models/Script.js");
const { default: Audio } = await import("../../models/Audio.js");
const { default: User } = await import("../../models/User.js");
const { default: audioRoutes } = await import("../../routes/audioRoutes.js");
const { default: i18n } = await import("../../i18n.js");

test("B9: a failed audio conversion returns an error", async (t) => {
  t.mock.method(Script, "findById", async () => ({ sentence: "Hello." }));
  t.mock.method(Audio.prototype, "save", async function () {
    return this;
  });
  t.mock.method(User, "updateOne", async () => ({ modifiedCount: 1 }));
  const s3 = t.mock.method(S3Client.prototype, "send", async () => ({}));
  const save = t.mock.method(Audio.prototype, "save", async function () {
    return this;
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({ text: "Hello", words: [] }));
  t.mock.method(console, "error", () => {});

  const response = await request(buildApp(audioRoutes, "admin"))
    .post("/api/audio")
    .field("scriptId", USER_ID)
    .attach("audio", Buffer.from("not audio"), "recording.webm")
    .timeout(5000)
    .expect(500);

  assert.equal(response.text, "Audio conversion failed");
  assert.equal(save.mock.callCount(), 0);
  assert.equal(s3.mock.callCount(), 0);
});

test("B10: French stress feedback is in French", () => {
  const text = (lng) => i18n.getFixedT(lng, "stressFeedback")("good");
  assert.notEqual(text("fr"), text("en"));
});
