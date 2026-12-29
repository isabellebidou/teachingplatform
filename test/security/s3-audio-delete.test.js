import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { buildApp, USER_ID } from "./setup.js";

await import("../../models/User.js");
await import("../../models/Script.js");
const { default: Audio } = await import("../../models/Audio.js");
const { default: audioRoutes } = await import("../../routes/audioRoutes.js");

const URL = "/api/user_audios/delete";
const MINE = "64b00000000000000000000a";
const THEIRS = "64b00000000000000000000b";

test("S3: users can delete only their own recordings", async (t) => {
  const stored = [
    { _id: MINE, _user: USER_ID, s3Key: "audios/mine" },
    { _id: THEIRS, _user: "64b000000000000000000002", s3Key: "audios/theirs" },
  ];
  const matching = (query) =>
    stored.filter(
      (a) =>
        query._id.$in.map(String).includes(a._id) &&
        (!query._user || String(query._user) === a._user),
    );
  // Works whether the route awaits the query or calls exec with a callback.
  const find = t.mock.method(Audio, "find", (query) => {
    const docs = matching(query);
    return {
      exec: (done) => done(null, docs),
      then: (resolve) => resolve(docs),
    };
  });
  const remove = t.mock.method(Audio, "deleteMany", async (query) => ({
    deletedCount: matching(query).length,
  }));
  const s3 = t.mock.method(S3Client.prototype, "send", async () => ({}));
  const body = { idsToDelete: [MINE, THEIRS] };

  await request(buildApp(audioRoutes)).delete(URL).send(body).expect(401);

  const app = buildApp(audioRoutes, "student");
  for (const bad of [{}, { idsToDelete: [] }, { idsToDelete: ["nope"] }]) {
    await request(app).delete(URL).send(bad).expect(400);
  }
  assert.equal(find.mock.callCount() + remove.mock.callCount(), 0);

  const res = await request(app).delete(URL).send(body).expect(200);
  assert.equal(res.body.deletedCount, 1);
  assert.deepEqual(
    s3.mock.calls.map((call) => call.arguments[0].input.Key),
    ["audios/mine"],
  );
});

test("failed S3 deletion keeps MongoDB records available for retry", async (t) => {
  t.mock.method(Audio, "find", async () => [
    { _id: MINE, _user: USER_ID, s3Key: "audios/mine" },
  ]);
  const remove = t.mock.method(Audio, "deleteMany", async () => ({ deletedCount: 1 }));
  t.mock.method(S3Client.prototype, "send", async () => {
    throw new Error("S3 unavailable");
  });
  t.mock.method(console, "error", () => {});

  await request(buildApp(audioRoutes, "student"))
    .delete(URL)
    .send({ idsToDelete: [MINE] })
    .expect(500);

  assert.equal(remove.mock.callCount(), 0);
});
