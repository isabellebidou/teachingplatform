import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import cookieSession from "cookie-session";
import request from "supertest";
import passport from "passport";
import requireCsrf from "../../middlewares/requireCsrf.js";
import authRoutes from "../../routes/authRoutes.js";

function buildCsrfApp() {
  const app = express();
  app.use(
    cookieSession({
      name: "session",
      keys: ["test-session-key"],
      sameSite: "lax",
      httpOnly: true,
    }),
  );
  app.use((req, res, next) => {
    req.logout = () => {
      req.user = null;
      if (req.session?.passport) delete req.session.passport;
    };
    next();
  });
  app.use(requireCsrf);
  authRoutes(app);
  app.get("/safe", (req, res) => res.sendStatus(204));
  app.post("/write", (req, res) => res.sendStatus(204));
  return app;
}

test("unsafe requests require the session CSRF token", async () => {
  const agent = request.agent(buildCsrfApp());
  const tokenResponse = await agent.get("/api/csrf-token").expect(200);
  const token = tokenResponse.body.token;

  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(tokenResponse.headers["cache-control"], /no-store/);
  assert.ok(tokenResponse.headers["set-cookie"].some((cookie) => /SameSite=Lax/i.test(cookie)));
  assert.ok(tokenResponse.headers["set-cookie"].some((cookie) => /HttpOnly/i.test(cookie)));

  await agent.get("/safe").expect(204);
  await agent.post("/write").expect(403);
  await agent.post("/write").set("X-CSRF-Token", "wrong-token").expect(403);
  await agent.post("/write").set("X-CSRF-Token", token).expect(204);
});

test("logout is no longer available as a state-changing GET", async () => {
  const agent = request.agent(buildCsrfApp());
  await agent.get("/api/logout").expect(404);
  await agent.post("/api/logout").expect(403);

  const { body } = await agent.get("/api/csrf-token").expect(200);
  await agent
    .post("/api/logout")
    .set("X-CSRF-Token", body.token)
    .expect(204);
});

test("Google login entry and callback remain wired", async (t) => {
  const authenticate = t.mock.method(
    passport,
    "authenticate",
    (strategy, options) => {
      assert.equal(strategy, "google");
      if (options) return (req, res) => res.redirect("https://accounts.google.test/oauth");
      return (req, res, next) => {
        req.user = { id: "test-user" };
        next();
      };
    },
  );
  const app = buildCsrfApp();

  await request(app)
    .get("/auth/google")
    .expect(302)
    .expect("Location", "https://accounts.google.test/oauth");
  await request(app).get("/auth/google/callback").expect(302).expect("Location", "/");
  assert.equal(authenticate.mock.callCount(), 2);
});
