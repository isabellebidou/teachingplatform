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

## 3. Remove legacy readings and consultations (B6, B7, B13)
- `/api/readings/pending`, the pending and own-readings lists, the "new reading" screen and `POST /api/readings`.
- `models/Consultation.js`. Database records are left untouched.

## 4. Small fixes
- A failed audio conversion returns an error (B9); French stress feedback loads French (B10).
- Stop logging new users' email and record (S12).

## 5. Dead files and packages
- Old seed rules, `EyePic.js`, `test-convert.js`, `ssh_test.txt`, `.gitmodules`, unused packages.

## 6. README
- What the app does, setup, `.env.example` (names only), test commands, deployment.

## Verify
- `npm test` and `npm run test:limits` after each step; client build after steps 2 and 3.
- By hand: home page payment links, admin screens, one recording with stress feedback.

## Decisions for you
- Do you still use the admin view of a user's readings and its PDF upload? Plan keeps them.
- Exercise generation (B3, B4) is switched off: fix later, or remove? Plan leaves it.
- The unused second stress analyser in `stress_engine/src/`: plan leaves it.
