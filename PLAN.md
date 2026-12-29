# Plan: make writing feedback work, and require login on paid AI routes

Scope: REVIEW.md B1, B2 and S8. Branch `fix/writing-feedback`, from `origin/main` (billing commit left out).

## Commits, then a PR
1. This plan.
2. Code.
3. Tests.
Then push, open a PR to `main`, wait for green checks. You merge and redeploy.

## Code
- B1: send the student's text to the model, as a `user` message in `routes/feedbackRoutes.js`.
- B2: rename `openAIKey` to `openaiKey` in `config/prod.js`. The setting stays `OPENAI_KEY`.
- S8: `requireLogin` on `/api/feedback` and `/api/exercice`.
- Remove `/api/exercice_static`: it cannot work (B5) and no client code calls it.
- Reject text that is not a string or is over 2000 characters.
- If OpenAI fails or is not configured, return an error, not the fake "goed / went" answer.
- Client: `/api/feedback` page becomes a signed-in page.

## Tests (`npm test`, OpenAI stubbed, no network)
- Anonymous gets 401 on both paid routes, and OpenAI is not called.
- The submitted text reaches the model.
- Production config exposes the key as `openaiKey`.
- Bad or too long text gets 400; an OpenAI failure gets an error.
- Each test is run against the old code first, to see it fail.

## Check by hand
- Local: sign in, submit a sentence with a mistake, get feedback about that sentence.
- Live after deploy: the same, and a signed-out request gets 401.

## Decisions for you
- Rate limit per user? Plan assumes not this round. Login alone lets any Google account spend credit.
- The 2000 character limit: change it if students write longer texts.

## Not in this round
- Exercise generation bugs (B3, B4); it is switched off in the client.
- Server-side recording quotas, the 3 failing engine tests.
