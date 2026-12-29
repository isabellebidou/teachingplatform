import test from "node:test";
import request from "supertest";
import { buildApp, OTHER_ID } from "./setup.js";

await import("../../models/Document.js");
const { default: documentRoutes } = await import("../../routes/documentRoutes.js");

test("S4: no route signs a storage path chosen by the caller", async () => {
  const path = encodeURIComponent(`pdf/${OTHER_ID}/file.pdf`);
  for (const type of ["student", "admin"]) {
    await request(buildApp(documentRoutes, type))
      .get(`/api/download_pdf/${path}`)
      .expect(404);
  }
});
