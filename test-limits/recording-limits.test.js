import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import * as h from "./harness.js";

const count = (list, status) => list.filter((s) => s === status).length;

async function upload(user, times) {
  const ids = [];
  for (let i = 0; i < times; i += 1) {
    const res = await h.record(user).expect(200);
    ids.push(res.body._id);
  }
  return ids;
}

const seed = (user, times) =>
  h.Audio.insertMany(Array.from({ length: times }, () => ({ _user: user.id })));

describe("recording limits", () => {
  before(h.start);
  after(h.stop);

  test("signed-out, guest and unknown types cannot record", async (t) => {
    const paid = h.fakePaidServices(t);
    await h.record().expect(401);
    for (const type of ["guest", "mystery"]) {
      await h.record(await h.newUser({ type })).expect(403);
    }
    assert.equal(paid.elevenLabs.mock.callCount(), 0);
  });

  for (const type of ["student", "teacher"]) {
    test(`${type}: 10 stored, a delete frees a slot, but not a daily one`, async (t) => {
      const paid = h.fakePaidServices(t);
      const user = await h.newUser({ type });
      const ids = await upload(user, 10);

      assert.equal((await h.record(user).expect(429)).body.limit, "stored");

      await h.deleteAudios(user, ids).expect(200);
      assert.equal(await h.stored(user), 0);
      assert.equal((await h.record(user).expect(429)).body.limit, "daily");
      assert.equal(paid.elevenLabs.mock.callCount(), 10);

      await h.yesterday(user, "recordingUsage");
      await upload(user, 1);
    });
  }

  test("a new day does not free stored recordings", async (t) => {
    h.fakePaidServices(t);
    const user = await h.newUser({ type: "student" });
    await upload(user, 10);
    await h.yesterday(user, "recordingUsage");
    assert.equal((await h.record(user).expect(429)).body.limit, "stored");
  });

  test("another user's delete request frees nothing", async (t) => {
    h.fakePaidServices(t);
    const owner = await h.newUser({ type: "student" });
    const other = await h.newUser({ type: "student" });
    const ids = await upload(owner, 2);
    await h.deleteAudios(other, ids).expect(200);
    assert.equal(await h.stored(owner), 2);
  });

  test("a failed transcription costs nothing", async (t) => {
    const paid = h.fakePaidServices(t);
    paid.elevenLabsDown = true;
    const user = await h.newUser({ type: "student" });
    for (let i = 0; i < 12; i += 1) await h.record(user).expect(500);
    assert.equal((await h.reload(user)).recordingUsage.count, 0);
    assert.equal(await h.stored(user), 0);
  });

  test("a failed storage upload uses a daily slot, as ElevenLabs was paid", async (t) => {
    const paid = h.fakePaidServices(t);
    paid.s3Down = true;
    const user = await h.newUser({ type: "student" });
    await h.record(user).expect(500);
    assert.equal((await h.reload(user)).recordingUsage.count, 1);
    assert.equal(await h.stored(user), 0);
  });

  test("exactly 10 are accepted when 25 arrive together", async (t) => {
    const paid = h.fakePaidServices(t);
    paid.s3Down = true; // stops after the paid call, which is what is counted
    const user = await h.newUser({ type: "student" });
    const results = await h.statuses(Array.from({ length: 25 }, () => h.record(user)));
    assert.equal(count(results, 429), 15);
    assert.equal(paid.elevenLabs.mock.callCount(), 10);
  });

  test(
    "simultaneous uploads never store more than 10",
    { todo: "known gap: the stored count is read before the recording is saved" },
    async (t) => {
      h.fakePaidServices(t);
      h.uniqueTimestamps(t);
      const user = await h.newUser({ type: "student" });
      await seed(user, 9);
      await h.statuses(Array.from({ length: 10 }, () => h.record(user)));
      const total = await h.stored(user);
      assert.ok(total <= 10, `stored ${total}`);
    },
  );

  test("size limit: 250000 bytes for students, none under 5 MB for admins", async (t) => {
    const paid = h.fakePaidServices(t);
    paid.elevenLabsDown = true; // a 500 means the size check was passed
    const student = await h.newUser({ type: "student" });
    const admin = await h.newUser({ type: "admin" });
    await h.record(student, Buffer.alloc(250000)).expect(500);
    await h.record(student, Buffer.alloc(250001)).expect(403);
    await h.record(admin, Buffer.alloc(250001)).expect(500);
    await h.record(admin, Buffer.alloc(5 * 1024 * 1024 + 1)).expect(500);
    assert.equal(paid.elevenLabs.mock.callCount(), 2);
  });

  test("admin has no stored or daily limit", async (t) => {
    h.fakePaidServices(t);
    const admin = await h.newUser({ type: "admin" });
    await seed(admin, 30);
    await upload(admin, 12);
  });
});
