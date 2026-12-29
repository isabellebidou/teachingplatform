import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import request from "supertest";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { buildApp, USER_ID } from "../security/setup.js";

await import("../../models/User.js");
const { default: User } = await import("../../models/User.js");
const { default: Script } = await import("../../models/Script.js");
const { default: Audio } = await import("../../models/Audio.js");
const { default: audioRoutes } = await import("../../routes/audioRoutes.js");

const webm = fs.readFileSync(new URL("../../test.webm", import.meta.url));
const today = () => new Date().toISOString().slice(0, 10);

function stubPipeline(t, { send, save } = {}) {
  const user = { recordingUsage: { day: today(), count: 0 } };

  t.mock.method(User, "updateOne", async (filter, update) => {
    if (filter["recordingUsage.day"]) {
      if (user.recordingUsage.day !== filter["recordingUsage.day"].$ne) {
        user.recordingUsage = { day: filter["recordingUsage.day"].$ne, count: 0 };
        return { modifiedCount: 1 };
      }
      return { modifiedCount: 0 };
    }

    if (filter["recordingUsage.count"]) {
      if (user.recordingUsage.count >= filter["recordingUsage.count"].$lt) {
        return { modifiedCount: 0 };
      }
      user.recordingUsage.count += update.$inc["recordingUsage.count"];
      return { modifiedCount: 1 };
    }

    if (update.$inc?.["recordingUsage.count"]) {
      user.recordingUsage.count += update.$inc["recordingUsage.count"];
    }
    return { modifiedCount: 1 };
  });
  t.mock.method(User, "findByIdAndUpdate", async () => ({}));
  t.mock.method(Script, "findById", async () => ({ sentence: "Hello." }));
  t.mock.method(Audio, "countDocuments", async () => 0);
  t.mock.method(Audio.prototype, "save", save ?? (async function () { return this; }));
  t.mock.method(S3Client.prototype, "send", send ?? (async () => ({})));
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ text: "Hello.", words: [] }),
  );
  t.mock.method(console, "error", () => {});

  return user;
}

function upload(type = "student", payload = webm) {
  return request(buildApp(audioRoutes, type))
    .post("/api/audio")
    .field("scriptId", USER_ID)
    .field("stress", "false")
    .attach("audio", payload, "recording.webm")
    .timeout(10000);
}

test("successful recording keeps its reserved daily slot", async (t) => {
  const user = stubPipeline(t);

  const response = await upload().expect(200);

  assert.equal(user.recordingUsage.count, 1);
  assert.equal(response.body.s3Key.startsWith(`audios/${USER_ID}/`), true);
  assert.equal(response.body.transcript, "Hello.");
});

test("conversion failure keeps the paid daily slot and writes nothing", async (t) => {
  const user = stubPipeline(t);
  const response = await upload("student", Buffer.from("not audio")).expect(500);

  assert.equal(response.text, "Audio conversion failed");
  assert.equal(user.recordingUsage.count, 1);
});

test("S3 upload failure attempts cleanup and keeps the paid daily slot", async (t) => {
  const user = stubPipeline(t, {
    send: async (command) => {
      if (command instanceof PutObjectCommand) throw new Error("put failed");
      return {};
    },
  });

  await upload().expect(500);

  assert.equal(user.recordingUsage.count, 1);
});

test("MongoDB save failure deletes the uploaded object and keeps the slot", async (t) => {
  const commands = [];
  const user = stubPipeline(t, {
    send: async (command) => {
      commands.push(command);
      return {};
    },
    save: async function () {
      throw new Error("save failed");
    },
  });

  await upload().expect(500);

  assert.deepEqual(commands.map((command) => command.constructor), [
    PutObjectCommand,
    DeleteObjectCommand,
  ]);
  assert.equal(commands[0].input.Key, commands[1].input.Key);
  assert.equal(user.recordingUsage.count, 1);
});

test("S3 cleanup failure does not hide the failed upload", async (t) => {
  const user = stubPipeline(t, {
    send: async (command) => {
      if (command instanceof PutObjectCommand) throw new Error("put failed");
      throw new Error("cleanup failed");
    },
  });

  await upload().expect(500);

  assert.equal(user.recordingUsage.count, 1);
});

test("transcription failure releases the daily slot", async (t) => {
  const user = stubPipeline(t);
  t.mock.method(globalThis, "fetch", async () => new Response("down", { status: 500 }));

  const response = await upload().expect(500);

  assert.equal(response.text, "Transcription failed");
  assert.equal(user.recordingUsage.count, 0);
});

test("the storage key ignores the uploaded file name", async (t) => {
  stubPipeline(t);

  const response = await request(buildApp(audioRoutes, "student"))
    .post("/api/audio")
    .field("scriptId", USER_ID)
    .field("stress", "false")
    .attach("audio", webm, `${"a".repeat(1200)}.webm`)
    .timeout(10000)
    .expect(200);

  assert.match(response.body.s3Key, new RegExp(`^audios/${USER_ID}/[0-9a-f-]{36}$`));
});
