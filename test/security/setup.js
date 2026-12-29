// Shared setup: dummy settings, no database, no network.
import express from "express";
import mongoose from "mongoose";

// config/prod.js reads these at import time, so set them before loading routes.
Object.assign(process.env, {
  AWS_REGION: "eu-west-3",
  ACCESS_KEY_ID: "test-key-id",
  AWS_SECRET_ACCESS_KEY: "test-secret",
  BUCKET_NAME: "test-bucket",
});

// An unstubbed database call fails at once instead of waiting for a connection.
mongoose.set("bufferCommands", false);

export const USER_ID = "64b000000000000000000001";
export const OTHER_ID = "64b000000000000000000002";

export const NOT_ADMINS = ["guest", "student", "teacher", "user"];

export function buildApp(routes, type) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    if (type) req.user = { id: USER_ID, _id: USER_ID, type };
    next();
  });
  routes(app);
  return app;
}
