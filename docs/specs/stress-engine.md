# Stress engine and stress guide

Rule-based English word-stress analysis of recordings (`stress_engine/`), and a static public guide page at `/stress`.

## What the app uses
- `stress_engine/index.js` exports `analyzeAudioStress` from `core/analyzeAudioStress.js`. This and `core/stressOverrides.js` are the only live engine code.
- It is imported by relative path (not an npm dependency).
- Not used by the app: `safe.js` (imported, never called), `src/server.js` (standalone HTTP wrapper, port 4317), `src/stressAnalyzer.js`, `src/syllables.js`, `src/wav.js` (wrapper and tests only), `src/elevenLabsAdapter.js` (no importer). `core/` has its own copies of the syllable and WAV code, so edit `core/`.

## Server integration
`routes/audioRoutes.js` (`buildStressFeedback`) calls `services/buildStressRequest.js` (`expectedText`, WAV as base64, ElevenLabs words, `script.partsOfSpeech`), then `generateStressFeedback` in `routes/helpers.js`. The lines are saved to `Audio.stressFeedback`; `AudioList.js` highlights the word before the arrow. See [audio-recording](audio-recording.md).

## Analysis (`core/analyzeAudioStress.js`)
- Returns `{ok, summary, words[]}`; errors are returned as `{ok: false, error}`, not thrown.
- Expected stress (`determineStressRule`), in order: one syllable; override; suffix (`tion`, `sion`, `ic` take the second syllable from the end, `ity` the third); two-syllable rules by part of speech with exception lists; three-syllable verb or noun; else first syllable.
- Observed stress: each word's duration is split equally among its syllables; the loudest or most voiced slice wins.
- Syllables come from a spelling heuristic plus `SPECIAL_SYLLABLES`.
- Add word exceptions in `core/stressOverrides.js` (zero-based syllable index, optionally per part of speech).

## Stress guide page
- Route `/stress` (public), linked in `Header.js` and `MobileMenu.js`.
- `client/src/components/SyllableStress.js`: examples and table are hardcoded here, independent of the engine rules.
- Text: `client/src/locales/{en,fr}/stress.json`; audio: `client/public/audio/*.mp3`; styles: `client/src/scripts/stress.css`.

## Tests
`npm test` includes `stress_engine/test/`. `guide.test.js` checks expected stress against the words on the `/stress` page (add new guide words there); `audioStressAnalyzer.test.js` covers the live code and `buildStressRequest`; `stressAnalyzer.test.js` covers the unused text analyzer.

## Known gaps
- Words are matched to transcript timings by position, so one extra or missing word shifts all later results.
- `t("word")` has no entry in the `stressFeedback` locale files, so each line starts with the literal "word", in French too. Rule explanations are English only.
- `stress_engine/README.md` documents the unused wrapper and a shorter output than `core/` returns (`syllables`, `partOfSpeech`, `rule` are missing).
