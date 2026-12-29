# Plan: enforce limits on paid services on the server

Scope: the rest of REVIEW.md S8. Branch `fix/usage-limits`, from `origin/main`.

## Limits
- Signed out: no paid services (sign-in is already required).
- Guest, or any unknown type: 5 OpenAI requests per day, no recordings.
- Student and teacher: 30 OpenAI requests per day, 10 recordings in total (as today).
- Admin: unlimited.

## Commits, then a PR
1. This plan.
2. Code.
3. Tests, each seen failing on the old code first.
Then you test by hand, and I push and open the PR when you say so.

## Code
- `models/User.js`: add `aiUsage { day, count }`; the day is the UTC date.
- One new middleware for `/api/feedback` and `/api/exercice`: count the request before calling OpenAI, answer 429 at the limit.
- Count in a single database update, so parallel requests cannot slip past.
- Invalid text (400) does not count; a failed OpenAI call does.
- `/api/audio`: refuse guests (403) and a student's 11th recording (429) before calling ElevenLabs.
- Reserve the recording slot first; give it back if transcription fails.
- Fix the 250 KB audio size check to use `type`, not `role` (B8), so admins are exempt.
- Client: show "limit reached" on the feedback page and the recorder.

## Tests (`npm test`, database and paid services stubbed)
- Each user type at and over its limit; paid service not called when refused.
- The daily count starts again the next day.

## Know before merging
- Deleting a recording does not give a slot back, as today.
- Someone with several Google accounts gets the guest allowance on each; keep the spending limits on OpenAI and ElevenLabs.
