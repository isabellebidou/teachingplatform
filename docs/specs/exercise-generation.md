# AI exercise generation (on hold)

OpenAI gap-fill generator for a grammar topic. Not available in the running app.

## Status
- `routes/exerciceRoutes.js` is **not mounted** in `index.js` (comment: mount once fixed).
- Both players hardcode `const Ai = false` and use stored drills; see [grammar-topics](grammar-topics.md).
- Tests still import and mount the route, so changes to it can fail `npm test`.

## Intended behaviour
- Takes the selected topic, picks a random `Theme` at the user's level, asks `gpt-4.1-mini` for 8 questions in JSON.
- Shares the daily AI allowance with writing feedback; see [usage-limits](usage-limits.md).
- Returns `{ questions, instructions }`; falls back to a fixed one-question sample. Nothing is saved.

## Code
- `routes/exerciceRoutes.js`: prompt, OpenAI call, fallback
- `i18n.js`, `locales/*/exercise.json`: instruction prefix
- `client/src/components/topics/TopicsDashboard.js`, `client/src/components/UserExercise.js`: callers behind `Ai`
- `seeds/themes.seed.js`, `seeds/data/themes.data.js`: themes (A1, A2, B1)

## API (only when mounted)
| Method | Path | Access |
|---|---|---|
| POST | `/api/exercice` `{ selectedTopic }` | signed in, daily AI limit |

## Data
- `models/Theme.js`: `name`, `level` (`A1`..`C2`). Used by this route only.
- `models/Exercise.js`, `models/StudentAttempt.js`: no route reads or writes them. `StudentAttempt` is not imported by `index.js`.
- `models/Level.js` (seeded by `seeds/levels.seed.js`): CEFR reference data, no reader.
- `Exercise` stores a correct option `key`; drills and the generator use `isCorrect`. Reconcile before saving output.

## Tests
- Signed-out rejection: `test/security/s8-paid-routes.test.js`
- Shared limit: `test/limits/usage-limits.test.js`, `test-limits/ai-limits.test.js`

## Known gaps (fix before mounting)
- `logError` is called but only imported as `error`: parse and OpenAI failures throw, and the request gets no response.
- The prompt interpolates `selectedTopic.name` and `.rule` objects (`[object Object]`) instead of `topicName` and `topicRule`.
- `selectedTopic.examples > 0` compares an array with a number; examples should be tested by `.length`.
- The topic comes from the client unvalidated: its text reaches the prompt, and missing arrays throw.
- No theme for the user's level (or no level) throws on `theme.name`.
- `generateWithRetry` and `hasExactlyOneCorrectAnswer` are never called, so output is not validated.
- Each parsed response is appended to `./r_data.json`.
