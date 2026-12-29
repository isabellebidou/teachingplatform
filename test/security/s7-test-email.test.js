import test from "node:test";
import request from "supertest";
import { buildApp } from "./setup.js";

await import("../../models/Document.js");
const { default: documentRoutes } = await import("../../routes/documentRoutes.js");

test("S7: there is no route that sends a test email", async () => {
  await request(buildApp(documentRoutes)).get("/api/testemail").expect(404);
});
