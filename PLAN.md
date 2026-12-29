# Plan: close three engineering readiness findings

**Branch:** `fix/readiness-security-storage`, based on `main`.

**Status:** Implemented: recording lifecycle, CSRF, and PDF upload protections are combined here.

## Recording lifecycle

- Convert audio before storage writes and release daily reservations on every failure before commit.
- Attempt awaited S3 cleanup when an upload or MongoDB save fails.
- Await S3 deletion before deleting MongoDB references so failed deletes remain retryable.
- Add regression coverage for upload failures, successful commit, and deletion errors.

## CSRF protection

- Set explicit `HttpOnly`, `SameSite=Lax`, and production `Secure` cookie settings.
- Require a session-bound `X-CSRF-Token` on `POST`, `PUT`, `PATCH`, and `DELETE` requests.
- Fetch the token through a no-store endpoint and attach it through the shared Axios interceptor.
- Move logout from GET to POST and test Google login route wiring and logout behavior.

## PDF upload

- Preserve admin-only access, enforce one PDF up to 5 MB, and validate MIME type and PDF header.
- Use a generated user-scoped S3 key and sanitized display title.
- Return client-safe upload errors and attempt storage cleanup when persistence fails.
- Show upload state/errors in the admin form and cover invalid files, limits, and storage failures in tests.

## Verification

- `npm test` and the client production build.
- Manual checks: recording upload/delete failure handling, Google sign-in and logout, and admin PDF upload validation.

## Limits

- PDF validation checks MIME type and signature; it does not parse the full PDF or scan for malware.
- PDF download/retrieval remains outside this change.
