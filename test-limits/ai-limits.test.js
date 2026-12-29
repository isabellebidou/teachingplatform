import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import * as h from "./harness.js";

const count = (list, status) => list.filter((s) => s === status).length;

describe("OpenAI limits", () => {
  before(h.start);
  after(h.stop);

  test("signed-out callers get 401 and nothing is paid for", async (t) => {
    const paid = h.fakePaidServices(t);
    await h.feedback().expect(401);
    await h.exercise().expect(401);
    assert.equal(paid.openai.mock.callCount(), 0);
  });

  for (const [type, limit] of [["guest", 5], ["mystery", 5], ["student", 30], ["teacher", 30]]) {
    test(`${type}: exactly ${limit} a day, one after another`, async (t) => {
      const paid = h.fakePaidServices(t);
      const user = await h.newUser({ type });
      for (let i = 0; i < limit; i += 1) await h.feedback(user).expect(200);
      await h.feedback(user).expect(429);
      await h.exercise(user).expect(429);
      assert.equal(paid.openai.mock.callCount(), limit);
    });

    test(`${type}: exactly ${limit} when 40 requests arrive together`, async (t) => {
      const paid = h.fakePaidServices(t);
      const user = await h.newUser({ type });
      const results = await h.statuses(Array.from({ length: 40 }, () => h.feedback(user)));
      assert.equal(count(results, 200), limit);
      assert.equal(count(results, 429), 40 - limit);
      assert.equal(paid.openai.mock.callCount(), limit);
    });
  }

  test("admin is not limited", async (t) => {
    h.fakePaidServices(t);
    const admin = await h.newUser({ type: "admin" });
    const results = await h.statuses(Array.from({ length: 50 }, () => h.feedback(admin)));
    assert.equal(count(results, 200), 50);
  });

  test("feedback and exercises share one allowance", async (t) => {
    h.fakePaidServices(t);
    const user = await h.newUser();
    for (let i = 0; i < 3; i += 1) await h.feedback(user).expect(200);
    for (let i = 0; i < 2; i += 1) await h.exercise(user).expect(200);
    await h.feedback(user).expect(429);
    await h.exercise(user).expect(429);
  });

  test("one user's usage does not affect another", async (t) => {
    h.fakePaidServices(t);
    const [first, second] = [await h.newUser(), await h.newUser()];
    for (let i = 0; i < 5; i += 1) await h.feedback(first).expect(200);
    await h.feedback(second).expect(200);
  });

  test("rejected input does not use up the allowance", async (t) => {
    h.fakePaidServices(t);
    const user = await h.newUser();
    for (const text of ["", "   ", 42, "a".repeat(2001)]) {
      await h.feedback(user, text).expect(400);
    }
    await h.post(user, "/api/exercice", {}).expect(400);
    assert.equal((await h.reload(user)).aiUsage?.count, undefined);
    await h.feedback(user, "a".repeat(2000)).expect(200);
  });

  test("a failed OpenAI call still counts", async (t) => {
    const paid = h.fakePaidServices(t);
    paid.openai.mock.mockImplementation(async () => {
      throw new Error("down");
    });
    const user = await h.newUser();
    for (let i = 0; i < 5; i += 1) await h.feedback(user).expect(502);
    await h.feedback(user).expect(429);
  });

  test("the allowance comes back the next day", async (t) => {
    h.fakePaidServices(t);
    const user = await h.newUser();
    for (let i = 0; i < 5; i += 1) await h.feedback(user).expect(200);
    await h.yesterday(user, "aiUsage");
    await h.feedback(user).expect(200);
    assert.equal((await h.reload(user)).aiUsage.count, 1);
  });

  test("a guest made student gets the higher limit the same day", async (t) => {
    h.fakePaidServices(t);
    const admin = await h.newUser({ type: "admin" });
    const user = await h.newUser();
    for (let i = 0; i < 5; i += 1) await h.feedback(user).expect(200);
    await h.feedback(user).expect(429);
    await h.put(admin, `/api/users/${user.id}`, { type: "student" }).expect(200);
    await h.feedback(user).expect(200);
  });

  test("users cannot raise their own limits", async (t) => {
    h.fakePaidServices(t);
    const user = await h.newUser();
    const forged = { type: "admin", aiUsage: { count: 0 }, language: "en" };
    await h.post(user, "/api/settings", forged).expect(200);
    await h.put(user, `/api/users/${user.id}`, forged).expect(403);
    assert.equal((await h.reload(user)).type, "guest");
  });
});
