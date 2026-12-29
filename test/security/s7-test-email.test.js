import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import nodemailer from "nodemailer";
import { buildApp } from "./setup.js";

await import("../../models/Reading.js");
await import("../../models/Document.js");
const { default: readingRoutes } = await import("../../routes/readingRoutes.js");

test("S7: there is no route that sends a test email", async (t) => {
  const mail = t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: (options, done) => done(null, {}),
  }));

  await request(buildApp(readingRoutes)).get("/api/testemail").expect(404);
  assert.equal(mail.mock.callCount(), 0);
});
