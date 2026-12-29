// Real routes and a real (throwaway) MongoDB. Only the paid services are faked.
import fs from "node:fs";
import express from "express";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { S3Client } from "@aws-sdk/client-s3";
import { Responses } from "openai/resources/responses/responses";

Object.assign(process.env, {
  OPENAI_KEY: "test-openai-key",
  AWS_REGION: "eu-west-3",
  ACCESS_KEY_ID: "test-key-id",
  AWS_SECRET_ACCESS_KEY: "test-secret",
  BUCKET_NAME: "test-bucket",
});

const { default: User } = await import("../models/User.js");
const { default: Audio } = await import("../models/Audio.js");
const { default: Script } = await import("../models/Script.js");
const { default: Theme } = await import("../models/Theme.js");

const modules = ["feedback", "exercice", "audio", "settings", "users"];
const routes = await Promise.all(
  modules.map(async (name) => (await import(`../routes/${name}Routes.js`)).default),
);

export { User, Audio };
export const WEBM = fs.readFileSync(new URL("../test.webm", import.meta.url));

export const app = express();
app.use(express.json());
// Stands in for Google sign-in: the user is reloaded on every request, as passport does.
app.use(async (req, res, next) => {
  const id = req.get("x-user");
  if (id) req.user = await User.findById(id);
  next();
});
routes.forEach((route) => route(app));

let server;
let script;

export async function start() {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  script = await Script.create({ sentence: "Hello, how are you?" });
}

export async function stop() {
  await mongoose.disconnect();
  await server.stop();
}

// Fakes the paid services and counts the calls made to them.
export function fakePaidServices(t) {
  const services = { elevenLabsDown: false, s3Down: false };
  services.openai = t.mock.method(Responses.prototype, "create", async () => ({
    output: [{ content: [{ text: '{"score":3,"errors":[],"suggestion":"ok"}' }] }],
  }));
  services.elevenLabs = t.mock.method(globalThis, "fetch", async () =>
    services.elevenLabsDown
      ? new Response("down", { status: 500 })
      : Response.json({ text: "Hello how are you", words: [] }),
  );
  t.mock.method(S3Client.prototype, "send", async () => {
    if (services.s3Down) throw new Error("S3 down");
    return {};
  });
  t.mock.method(console, "error", () => {});
  // The exercise route picks a random theme before calling OpenAI.
  t.mock.method(Theme, "aggregate", async () => [{ name: "Work" }]);
  return services;
}

export const newUser = (fields = {}) => User.create({ type: "guest", ...fields });
export const reload = (user) => User.findById(user.id);
export const stored = (user) => Audio.countDocuments({ _user: user.id });

// services/convertWebmToWav.js names temporary files by the millisecond, so two
// uploads in the same millisecond collide. Give each call its own value.
export function uniqueTimestamps(t) {
  let now = Date.now();
  t.mock.method(Date, "now", () => (now += 1));
}

// A request that never gets an answer must fail the test, not stall the run.
const as = (test, user) =>
  (user ? test.set("x-user", user.id) : test).timeout(20000);

export const feedback = (user, text = "She go home.") =>
  as(request(app).post("/api/feedback"), user).send({ text });

export const exercise = (user) =>
  as(request(app).post("/api/exercice"), user).send({
    selectedTopic: {
      name: "Past",
      allowedAnswers: [],
      allowedIncorrectAnswers: [],
      suggestions: [],
    },
  });

export const record = (user, audio = WEBM) =>
  as(request(app).post("/api/audio"), user)
    .field("scriptId", script.id)
    .attach("audio", audio, "recording.webm");

export const deleteAudios = (user, ids) =>
  as(request(app).delete("/api/user_audios/delete"), user).send({ idsToDelete: ids });

export const post = (user, url, body) => as(request(app).post(url), user).send(body);
export const put = (user, url, body) => as(request(app).put(url), user).send(body);

export const statuses = async (requests) =>
  (await Promise.all(requests)).map((res) => res.status);

export const yesterday = (user, field) =>
  User.updateOne({ _id: user.id }, { [`${field}.day`]: "2000-01-01" });
