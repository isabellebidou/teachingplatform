import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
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
  assert.equal(s3.mock.callCount(), URLS.length);
  assert.equal(s3.mock.calls[0].arguments[0].input.ContentType, "application/pdf");
  assert.match(s3.mock.calls[0].arguments[0].input.Key, /^pdf\/.+\/[\da-f-]+\.pdf$/i);
});

test("PDF upload rejects missing, non-PDF, and oversized files before storage", async (t) => {
  const s3 = t.mock.method(S3Client.prototype, "send", async () => ({}));
  const save = t.mock.method(Document.prototype, "save", async function () {
    return this;
  });
  const app = buildApp(documentRoutes, "admin");

  await request(app).post(URLS[0]).expect(400);
  await request(app)
    .post(URLS[0])
    .attach("document", Buffer.from("not a PDF"), {
      filename: "file.pdf",
      contentType: "application/pdf",
    })
    .expect(415);
  await request(app)
    .post(URLS[0])
    .attach("document", Buffer.from("%PDF-1.4"), {
      filename: "file.pdf",
      contentType: "text/plain",
    })
    .expect(415);
  await request(app)
    .post(URLS[0])
    .attach("document", Buffer.alloc(5 * 1024 * 1024 + 1, 0x41), {
      filename: "large.pdf",
      contentType: "application/pdf",
    })
    .expect(413);

  assert.equal(s3.mock.callCount(), 0);
  assert.equal(save.mock.callCount(), 0);
});

test("a failed database save cleans up the S3 object", async (t) => {
  const commands = [];
  t.mock.method(S3Client.prototype, "send", async (command) => {
    commands.push(command);
    return {};
  });
  t.mock.method(Document.prototype, "save", async function () {
    throw new Error("database unavailable");
  });
  t.mock.method(console, "error", () => {});

  const response = await upload(buildApp(documentRoutes, "admin"), URLS[0]).expect(500);

  assert.deepEqual(commands.map((command) => command.constructor), [
    PutObjectCommand,
    DeleteObjectCommand,
  ]);
  assert.equal(commands[0].input.Key, commands[1].input.Key);
  assert.deepEqual(response.body, { error: "Could not save document" });
});

test("an S3 failure is reported and triggers best-effort cleanup", async (t) => {
  const commands = [];
  t.mock.method(S3Client.prototype, "send", async (command) => {
    commands.push(command);
    if (command instanceof PutObjectCommand) throw new Error("storage unavailable");
    return {};
  });
  t.mock.method(Document.prototype, "save", async function () {
    return this;
  });
  t.mock.method(console, "error", () => {});

  const response = await upload(buildApp(documentRoutes, "admin"), URLS[0]).expect(502);

  assert.deepEqual(commands.map((command) => command.constructor), [
    PutObjectCommand,
    DeleteObjectCommand,
  ]);
  assert.equal(response.body.error, "Document storage is unavailable");
});
