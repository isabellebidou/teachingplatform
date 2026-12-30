# Audio recording

Students read a script aloud; the server transcribes it, gives word and stress feedback, and stores the recording in S3.

## Behaviour
- `/dashboard` (signed in): pick a script, record, preview, upload. Past recordings show transcript, feedback and highlighted stress mistakes; clicking one loads a playback URL.
- Recording is for `student`, `teacher` and `admin`. Non-admins: 250,000 bytes per upload, plus daily and stored caps (see [usage-limits](usage-limits.md)). Multer caps everyone at 5 MB.
- The 30 s maximum is client side only (disabled Upload button).

## Upload pipeline (`routes/audioRoutes.js`)
1. `requireLogin`, `requireRecordingAccess`, multer (memory, field `audio`).
2. Size check, script lookup, `reserveRecording`.
3. ElevenLabs speech-to-text (`scribe_v1`). Failure releases the daily slot; after success the slot stays used.
4. Word feedback: set comparison of script and transcript.
5. ffmpeg converts to 16 kHz mono WAV (used for analysis only).
6. The original upload goes to S3 at `audios/<userId>/<uuid>`, then the `Audio` document is saved. If the save fails, the S3 object is deleted.
7. Best effort, after commit: stress feedback (see [stress-engine](stress-engine.md)), vowel feedback, `User.numberOfRecordings` increment.

Body fields: `audio`, `scriptId`, `lang` (`en`/`fr`), optional `stress` (default true) and `vowel` (default false). `vowel=true` posts the WAV and `script.targetVowels` matches to `VOWEL_QUALITY_URL/analyze`; the client never sends it.

## API
| Method and path | Access | Notes |
|---|---|---|
| `POST /api/audio` | student, teacher, admin | returns the Audio document; 400, 403, 404, 429 `{limit: "daily"\|"stored"}`, 500 |
| `GET /api/user_audios` | signed in | own recordings, `_script` populated |
| `GET /api/audio-url/:id` | owner | S3 signed URL, 10 minutes |
| `DELETE /api/user_audios/delete` | signed in | `{idsToDelete: [...]}`; deletes only own; S3 first, so a failure keeps the records |
| `GET /api/scripts` | public | all scripts |

POST and DELETE need the CSRF token (see [auth](auth.md)). Deleting frees a stored slot, not a daily one. There is no automatic expiry.

## Data
- `models/Audio.js`: `_user`, `_script`, `s3Key`, `mimeType`, `transcript`, `feedback[]`, `stressFeedback[]`, `createdAt`.
- `models/Script.js`: `sentence`, `visual` (capitals mark stress), `difficulty`, `partsOfSpeech` (word to POS, or an array for repeated words), `targetVowels[]`.

## Scripts and seed
- Data: `seeds/data/scripts.js`; runner: `node seeds/seedscripts.js`.
- The runner deletes all scripts first. New ids leave old recordings without a script. See [operations](operations.md).
- `seeds/data/_scripts.js` is not imported. `docs/SEEDINDSCRIPTS.md` is stale (wrong data file, paths and field names).

## Code
- Client: `client/src/components/UserDashboard.js`, `SelectSentence.js`, `audios/AudioRecorder.js`, `audios/AudioList.js`; thunks in `client/src/actions/index.js`. `audios/FakeAudioList.js` and `AudioPlayer.js` are not used by the app.
- Server: `routes/audioRoutes.js`, `routes/scriptRoutes.js`, `routes/helpers.js` (feedback), `config/audioUpload.js`, `services/elevenLabsTranscription.js`, `services/convertWebmToWav.js`, `services/s3.js`.
- Strings: `client/src/locales/{en,fr}/audio.json`, `locales/{en,fr}/feedback.json`.

## Tests
`npm test`: `test/audio/` (conversion, failures, lifecycle), `test/security/s3-audio-delete.test.js`. `npm run test:limits`: `test-limits/recording-limits.test.js`. `test.webm` (repo root) is a fixture.

## Known gaps
- `vowelQualityFeedback` is not in the Audio schema, so it is neither saved nor returned.
- `convertWebmToWav` leaves temp files behind when ffmpeg fails.
- The recorder never stops the microphone stream tracks, does not handle a denied microphone, and labels every blob `audio/webm`.
- Upload errors other than 429 are only logged to the console. Delete errors are not handled.
- `!auth.type === "admin"` in `AudioRecorder.uploadAudio` is always false (the disabled button still enforces 30 s).
