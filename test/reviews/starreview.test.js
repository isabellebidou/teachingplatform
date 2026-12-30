import assert from "node:assert/strict";
import test, { mock } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import { buildApp } from "../security/setup.js";
import "../../models/StarReview.js";
import starReviewRoutes from "../../routes/starReviewRoutes.js";

const StarReview = mongoose.model("starreviews");
const save = mock.method(StarReview.prototype, "save", async function () { return this; });

// The route also marks the signed-in user as having left a review.
const app = buildApp((server) => {
  server.use((req, res, next) => {
    req.user.save = async () => ({ hasReviews: true });
    next();
  });
  starReviewRoutes(server);
}, "guest");

const post = (body) => request(app).post("/api/starreview").send(body);

test("a rating outside 1 to 5 whole stars is rejected", async () => {
  for (const number of [undefined, null, 0, -1, 6, 2.5, "5", "many", 1e9]) {
    const res = await post({ name: "A", comment: "B", number });
    assert.equal(res.status, 400, `number ${number}`);
  }
  assert.equal(save.mock.callCount(), 0);
});

test("a whole rating from 1 to 5 is saved", async () => {
  for (const number of [1, 5]) {
    assert.equal((await post({ name: "A", number })).status, 200);
  }
  assert.equal(save.mock.callCount(), 2);
});
