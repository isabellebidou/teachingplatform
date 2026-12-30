# Usage limits

Server-side daily caps on paid AI calls and recordings, per user.

## Behaviour

| Role | AI requests per day | Recordings per day | Stored recordings |
|---|---|---|---|
| guest / unknown | 5 | none (403) | none |
| student, teacher | 30 | 10 | 10 |
| admin | unlimited | unlimited | unlimited |

- Days are UTC; counters reset on the first use of a new day.
- AI allowance is one shared counter (`aiUsage`) for writing feedback and exercise generation (the latter is not mounted).
- AI use is counted before the provider call and is not refunded if the call fails. Invalid input is rejected before counting. Over the limit: 429.
- Recordings: over a limit gives 429 with `limit: "stored"` or `"daily"`. The daily slot is returned only if transcription did not succeed; once it has been paid for, later failures keep the slot.
- Deleting a recording frees a stored slot, not a daily one.
- Non-admin uploads over 250000 bytes get 403 before any slot is taken.

## Code

- `middlewares/usageLimits.js`: all limit constants, `limitAiRequests`, `requireRecordingAccess`, `reserveRecording`, `releaseRecording`
- Callers: `routes/feedbackRoutes.js`, `routes/audioRoutes.js`, `routes/exerciceRoutes.js`
- Client messages: `components/audios/AudioRecorder.js`, `components/FeedbackForm.js`

## API affected

| Method and path | Access |
|---|---|
| POST `/api/feedback` | signed in; AI limit |
| POST `/api/audio` | student, teacher, admin; recording limits |
| POST `/api/exercice` | not mounted; signed in, AI limit |

See [writing-feedback.md](writing-feedback.md), [audio-recording.md](audio-recording.md), [exercise-generation.md](exercise-generation.md).

## Data

`User.aiUsage` and `User.recordingUsage`: `{ day: "YYYY-MM-DD", count }`. Stored count is a live count of `audios` for the user; `numberOfRecordings` is a lifetime statistic, not used for limits.

A new paid route should use `requireLogin`, then input validation, then `limitAiRequests`.

## Tests

- `npm test`: `test/limits/usage-limits.test.js`, `test/audio/recording-lifecycle.test.js`
- `npm run test:limits`: `test-limits/` (real throwaway MongoDB, downloaded on first run; paid services faked). Not run by CI.

## Known gaps

- The stored-recordings cap is count-then-act (`reserveRecording`), and the recording is saved only after transcription. Parallel uploads can exceed 10 stored; only the daily counter is atomic.
- The writing feedback limit message is hardcoded English.
