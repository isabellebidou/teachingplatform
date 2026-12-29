# Plan: final cleanups

Branch `chore/final-cleanup`, from `origin/main`. One commit per step, then a PR when you say so.

## 1. Stress engine
- Cause: without a part of speech, two-syllable words skip the exception lists, so correct "po-LITE" is marked wrong.
- Fix in `determineStressRule`: check the exception lists before the first-syllable fallback.
- Update the one outdated test (extra result fields); all 26 pass.
- Run the engine tests from `npm test`, so CI covers them.

## 2. Remove the legacy Stripe API flow (B12)
- Billing routes, `/payment` and `/completion` screens, checkout forms, Stripe packages and keys.
- Keep the pricing cards and your Stripe links.

## 3. Remove all readings and consultations code (B6, B7, B13, B15)
- Every `/api/readings` route, `/api/document_upload`, the `Reading` and `Consultation` models.
- All reading screens, the reducer, links to `/readings`, and the readings lookup in the users list.
- `/users/dashboard`: nothing links to it and only the profile would remain, so it goes too.
- Keep PDF upload for later: `/documents`, `/api/pdf_document_upload`, the `Document` model.
- Update the security tests that call removed routes. Database records and stored files are left untouched.

## 4. Small fixes
- A failed audio conversion returns an error (B9); French stress feedback loads French (B10).
- Stop logging new users' email and record (S12).

## 5. Dead files and packages
- Old seed rules, `EyePic.js`, `test-convert.js`, `ssh_test.txt`, `.gitmodules`, unused packages.

## 6. README
- Opens for someone who has never used the platform: what it is for, who it helps, what a learner can do.
- Inviting but factual: only features that work today, nothing on hold. No emojis.
- Then, for developers, the basics to run the app:
  - Needed: Node 22, MongoDB, ffmpeg, Google OAuth, S3, OpenAI and ElevenLabs keys.
  - Install (server and `client/`), configure, seed, `npm run dev`, ports, how to make yourself admin.
  - Test commands and production settings.
- Local runs read `config/dev.js` (not a `.env` file): add `config/dev.example.js` with names only.
- Kept concise. You review the wording before the PR.

## Verify
- `npm test` and `npm run test:limits` after each step; client build after steps 2 and 3.
- By hand: home page payment links, admin screens, one recording with stress feedback.

## Not in this round
- Finishing PDF upload.
- Exercise generation: on hold until its issues are fixed (B3, B4 and a look at the rest before going live).
- Comparing `stress_engine/src/` with the engine in use; both stay until then.
