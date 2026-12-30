# Localization

English/French UI and server feedback, using i18next on both sides (two separate setups).

## Behaviour
- Language is `user.language` (`en` default, `models/User.js`). There is no browser detection: signed-out visitors always see English.
- A signed-in user picks it in the header popup; `App.js` then calls `i18n.changeLanguage(auth.language)`.
- Legal-page links are chosen by browser region, not by this setting (see [coaching-offers](coaching-offers.md)).

## Code
- Client: `client/src/i18n.js`, `client/src/locales/{en,fr}/*.json`
  - Namespaces: `landing`, `audio`, `exercise`, `topic`, `stress`, `offers`
- Server: `i18n.js`, `locales/{en,fr}/*.json`
  - Namespaces: `feedback`, `exercise`, `stressFeedback`
  - Used by `routes/helpers.js` (recording and stress feedback) and `routes/exerciceRoutes.js` (not mounted)
- Switcher: `client/src/components/{Header,Settings}.js`
- Writing feedback does not use i18next: the prompt asks for French or English (`routes/feedbackRoutes.js`).
- Database content is stored as `{ en, fr }` fields (see [content](content.md)); components pick with `i18n.language`.

## API
| Method | Path | Access |
|--------|------|--------|
| POST | `/api/settings` `{ language }` | signed in (CSRF) |

## How to add a string
1. Add the same key to `en/<ns>.json` and `fr/<ns>.json` (client or server folder, as above).
2. Client: `const { t } = useTranslation("<ns>")`, then `t("key")`.
3. Server: `i18n.getFixedT(lang, "<ns>")`, or `t("<ns>:key")`.
4. New namespace: create both files and register them in the matching `i18n.js`.

Traps:
- Server English stress file is `stressFeedBack.json` (capital B), French is `stressFeedback.json`; imports are case-sensitive on Linux.
- Server JSON imports need `with { type: "json" }`.

## Tests
No dedicated i18n tests, and no check that EN and FR keys match.

## Known gaps
- Hardcoded English in the UI, e.g. "Selected Offer" and "Bank transfer" (`Landing.js`), review popup (`StarReview.js`), video buttons, settings popup, `FaqForm.js`, offer descriptions (`client/src/locales/landingOffers.js`).
- `fr/landing.json` lacks `h2CorporateOffersLegend` and `pCorporateOffer`.
- `client/src/locales/en/document.json` and `writing.json` are empty and not registered.
- `<html lang="en">` never changes.
- `/api/settings` does not validate the language value.
