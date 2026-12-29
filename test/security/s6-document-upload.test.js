import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { buildApp, NOT_ADMINS, OTHER_ID } from "./setup.js";

const { default: Reading } = await import("../../models/Reading.js");
const { default: Document } = await import("../../models/Document.js");
const { default: readingRoutes } = await import("../../routes/readingRoutes.js");

const URLS = ["/api/document_upload", "/api/pdf_document_upload"];

const upload = (app, url) =>
  request(app)
    .post(url)
    .field("readingId", OTHER_ID)
    .attach("document", Buffer.from("%PDF-1.4"), "file.pdf");

test("S6: only admins can upload documents", async (t) => {
  const s3 = t.mock.method(S3Client.prototype, "send", async () => ({}));
  t.mock.method(Reading, "findById", async () => ({ save: async () => {} }));
  t.mock.method(Document.prototype, "save", async function () {
    return this;
  });

  for (const url of URLS) {
    await upload(buildApp(readingRoutes), url).expect(401);
    for (const type of NOT_ADMINS) {
      await upload(buildApp(readingRoutes, type), url).expect(403);
    }
  }
  assert.equal(s3.mock.callCount(), 0);

  for (const url of URLS) {
    await upload(buildApp(readingRoutes, "admin"), url).expect(200);
  }
});
