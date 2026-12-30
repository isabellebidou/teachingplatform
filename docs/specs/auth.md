# Auth, sessions, CSRF and roles

Google sign-in, a signed cookie session, a CSRF token on writes, and four roles checked on the server and in the React router.

## Behaviour

- Sign-in is Google OAuth only. First sign-in creates a `guest` user and calls the new-user webhook; later sign-ins only fill an empty name or avatar.
- Session: `cookie-session` cookie `session`, 30 days, `httpOnly`, `sameSite=lax`, `secure` in production.
- CSRF: every method except GET/HEAD/OPTIONS needs `X-CSRF-Token` equal to `req.session.csrfToken`, else 403. This applies globally. The client axios interceptor fetches and caches the token; use `axios`, not `fetch`, for writes.
- Roles (`user.type`): `guest` (default), `student`, `teacher`, `admin`. Admins change roles (see [users-admin.md](users-admin.md)); the first admin is set directly in the database. Unknown values are limited like guests ([usage-limits.md](usage-limits.md)).
- Client `auth` state: `null` while loading, `false` signed out, else the user document.

## Guards

| Server | Result |
|---|---|
| `requireLogin` | 401 without `req.user` |
| `requireAdminAccess` (use after `requireLogin`) | 403 unless `admin` |
| `requireRecordingAccess` | 403 for guests and unknown types |

| Client | Routes (`components/App.js`) |
|---|---|
| `ProtectedRoute` (signed in) | `/dashboard`, `/board`, `/userdata*`, `/api/feedback` |
| `RestrictedRoute` (admin) | `/documents`, `/users`, `/admin`, `/faq/add` |

Client guards and hidden menu items (`Header.js`, `MobileMenu.js`) are cosmetic; enforce access on the server.

## Code

- `index.js` (session, passport, `requireCsrf` order), `services/passport.js`, `routes/authRoutes.js`
- `middlewares/requireLogin.js`, `requireAdminAccess.js`, `requireCsrf.js`, `usageLimits.js`
- `client/src/index.js` (CSRF interceptor), `client/src/reducers/authReducer.js`, `client/src/setupProxy.js` (dev proxy to port 8000)
- Config: `config/keys.js` picks `prod.js` (env vars) or `dev.js` (copy of `dev.example.js`)

## API

| Method and path | Access |
|---|---|
| GET `/auth/google`, `/auth/google/callback` | public |
| GET `/api/current_user` | public; full user document, empty if signed out |
| GET `/api/csrf-token` | public |
| POST `/api/logout` | public, CSRF token required; 204 |

## Data

`models/User.js` (collection `users`): `googleId`, names, `avatar`, `email`, `type`, `level`, `language`, usage counters and flags.

## Tests

`npm test`: `test/security/csrf.test.js`, `s1-admin-access`, `s5-other-users-data`, `s8-paid-routes`. Shared app builder with a fake user: `test/security/setup.js`.

## Known gaps

- The client caches the CSRF token and never refetches it after a 403; a lost or replaced session needs a page reload.
- `middlewares/requireCredits.js` is unused and `User` has no `credits` field.
- The approval popup for guests (`components/Approval.js`) has an always-true condition, so French browsers see both the French and English messages.
