import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { S3Client } from "@aws-sdk/client-s3";
import { buildApp, NOT_ADMINS } from "./setup.js";

const { default: Document } = await import("../../models/Document.js");
const { default: documentRoutes } = await import("../../routes/documentRoutes.js");

const URLS = ["/api/pdf_document_upload"];

const upload = (app, url) =>
  request(app)
    .post(url)
    .attach("document", Buffer.from("%PDF-1.4"), "file.pdf");

test("S6: only admins can upload documents", async (t) => {
  const s3 = t.mock.method(S3Client.prototype, "send", async () => ({}));
  t.mock.method(Document.prototype, "save", async function () {
    return this;
  });

  for (const url of URLS) {
    await upload(buildApp(documentRoutes), url).expect(401);
    for (const type of NOT_ADMINS) {
      await upload(buildApp(documentRoutes, type), url).expect(403);
    }
  }
  assert.equal(s3.mock.callCount(), 0);

  for (const url of URLS) {
    await upload(buildApp(documentRoutes, "admin"), url).expect(200);
  }
});
