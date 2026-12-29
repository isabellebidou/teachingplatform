import passport from "passport";
import { logError } from "../services/utils.js";
import { randomBytes } from "node:crypto";

export default (app) => {

  app.get(
    "/auth/google",
    passport.authenticate("google", {
      scope: ["profile", "email"],
    prompt: 'select_account',
    })
  );

  app.get(
    "/auth/google/callback",
    passport.authenticate("google"),
    (req, res) => {
      res.redirect("/");
    }
  );

  app.post("/api/logout", (req, res) => {
    try {
      req.logout();
      res.status(204).end();
    } catch (err) {
      logError(err);
      res.status(500).json({ error: "Could not log out" });
    }
  });

  app.get("/api/csrf-token", (req, res) => {
    try {
      if (!req.session) req.session = {};
      if (typeof req.session.csrfToken !== "string") {
        req.session.csrfToken = randomBytes(32).toString("base64url");
      }

      res.set("Cache-Control", "no-store").json({ token: req.session.csrfToken });
    } catch (err) {
      logError(err);
      res.status(500).json({ error: "Could not create CSRF token" });
    }
  });

  app.get("/api/current_user", (req, res) => {
    try {
      res.send(req.user);
    } catch (err) {
      logError(err);
    }
  });
};
