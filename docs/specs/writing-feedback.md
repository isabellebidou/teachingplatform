# Writing feedback

A signed-in user submits a short text and receives OpenAI corrections, a suggestion and a score.

## Behaviour
- Page `/board`; the menu shows it to signed-in non-guests. The API itself also serves guests.
- Text: non-blank string, max 2000 characters.
- Reply language follows `user.language` (`fr` gives French, otherwise English).
- Invalid input does not use the daily allowance; a failed OpenAI call does. Limits: [usage-limits](usage-limits.md).
- Nothing is stored.

## Code
- `routes/feedbackRoutes.js`: validation, prompt, model (`gpt-4.1-mini`, Responses API, 800 output tokens)
- `client/src/components/FeedbackForm.js` (form and result), `UserBoard.js` (page)
- `client/src/components/App.js`: routes; `Header.js`, `MobileMenu.js`: menu entry
- Key: `openaiKey` in config (`OPENAI_KEY` in production); see [operations](operations.md)

## API
`POST /api/feedback` `{ text }`: signed in, CSRF token, daily AI limit.

- 200: `{ errors: [{ error, correction, explanation }], suggestion, score (1-5), originalText }`
- 400 invalid text, 401 signed out, 403 CSRF, 429 daily limit
- 502 OpenAI or JSON parse failure, 503 no API key

The response shape is requested in the prompt only; it is not validated.

## Tests
- `test/feedback/writing-feedback.test.js`: input, errors, text reaches the model
- `test/security/s8-paid-routes.test.js`, `test/limits/usage-limits.test.js`, `test-limits/ai-limits.test.js`

## Known gaps
- The form is hardcoded English; `client/src/locales/en/writing.json` is empty and not loaded. See [localization](localization.md).
- No length limit or counter in the textarea; over 2000 characters shows a generic failure.
- `locales/*/feedback.json` at the repo root is not used by this feature despite the name.
- `App.js` also declares a client route at `/api/feedback`, a path the server and dev proxy treat as API. Use `/board`.
