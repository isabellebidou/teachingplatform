# Operations

Server bootstrap, configuration, build and deployment, S3, webhook, analytics and CI.

## Bootstrap (`index.js`, ESM, Node 22)
Order: JSON parsers, HTTPS redirect (production), cookie session (30 days), Passport, CSRF check, routes, static client (production), then MongoDB connect and listen on `PORT` (default 8000).
- New route file: export `(app) => {}` and add it to the array in `index.js`. New model: import it there **before** the routes.
- `routes/exerciceRoutes.js` is deliberately not mounted ([exercise-generation](exercise-generation.md)).
- Non-GET requests need a CSRF token ([auth](auth.md)); the client's axios interceptor adds it, plain `fetch` does not.

## Configuration
- `config/keys.js`: `NODE_ENV=production` uses `config/prod.js` (environment variables, names listed there); otherwise `config/dev.js` (git-ignored; template `config/dev.example.js`).
- Dev: `npm run dev`; `client/src/setupProxy.js` forwards `/api/` and `/auth/google` to port 8000.

## Build and serve
- `npm run build` builds `client/build`; `npm start` serves it when `NODE_ENV=production`, with an `index.html` fallback for any other GET.
- HTTPS is enforced by `express-sslify`, trusting `x-forwarded-proto`.
- Host is Railway (per the legal notice). `nixpacks.toml` adds `ffmpeg` and sets `npm start`. Audio conversion uses the `ffmpeg-static` package, not the system binary.
- `package.json` also has a `heroku-postbuild` script.

## Health
`GET /health` (public, not under `/api`, so not proxied in dev): database ping, session state and, in production, a request to the OAuth callback URL. 200 or 500.

## S3 (`services/s3.js`)
`uploadFile`, `deleteFile`, `deleteSeveralAudios`, `getObjectSignedUrl` (600 s). Upload limits: `config/audioUpload.js`, `config/pdfUpload.js` (5 MB each). Users: [audio-recording](audio-recording.md), [documents](documents.md), [content](content.md).

## Webhook (`services/webhook.js`)
On first sign-in, `notifyNewUser` POSTs `{ event: "new_user", user, timestamp }` to `WEBHOOK_URL`. Not awaited, 3 s timeout, failures only warn.

## Analytics and cookie consent
- Google Analytics: `client/public/index.html` only defines the `gtag` queue; `client/src/utils/analytics.js` loads Google's script once cookies are accepted. `components/AnalyticsTracker.jsx` sends the user id and role after login.
- Consent banner (`react-cookie-consent`) is in `Landing.js` only.

## Logging
`services/utils.js`: `logError` prints only outside production; `log` and `warn` are switched off.

## CI and tests
- `.github/workflows/test.yml`: on push and PR, `npm ci` and `npm test` (root and `stress_engine`).
- `npm run test:limits`: not in CI; downloads a temporary MongoDB.
- The client is neither built nor tested in CI. No tests for health or webhook.

## Known gaps
- Errors handled with `logError` leave no trace in production.
- `uncaughtException` and `unhandledRejection` are only logged; the process keeps running.
- Consent cannot be withdrawn in the app, and the banner text (`pCookie`) does not mention analytics.
- The webhook sends `user.name`, which is not in the User model, so only the email identifies the user.
- `client/public/sitemap.xml` points to the old Railway URL, not the canonical domain; meta descriptions in `index.html` are empty.
- `_deleteSeveralAudios` in `s3.js` is unused and references an unimported `Audio`.
