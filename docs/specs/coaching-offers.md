# Coaching offers

The landing page that sells coaching: offers, booking, payment, chatbot and legal notices.

Business facts (services, prices, policies) are summarised in [knowledge.md](../../knowledge.md). The site does not read that file.

## Behaviour
- `/` shows, in order: video, consultation booking, adult offers (individual/corporate, online/on-site), prépa khôlle offers, features, reviews, articles, FAQs, terms, contact, chatbot, cookie banner. Content blocks: [content](content.md).
- Picking a card shows "Selected Offer" with two payment buttons, disabled when signed out (any role once signed in):
  - Bank transfer: popup with bank details, amount and offer reference.
  - Stripe: opens the offer's hosted payment link. There is no checkout, webhook or payment record in the app.
- Booking is an external Google Calendar link.

## Code (`client/src/`)
- Page: `components/Landing.js` (includes the booking links)
- **Offers, prices, Stripe links, titles:** `client/src/locales/landingOffers.js`
- Cards and popup: `components/PricingCard.js`, `PaymentDetails.js`
- Page copy: `locales/{en,fr}/landing.json` ([localization](localization.md))
- Legal: `components/LegalNotice.js` (`/legalnotice`), `MentionsLegales.js` (`/mentionslegales`), linked from `Footer.js` and the cookie banner
- Chatbot: `components/Chatbot.jsx`, an iframe on an externally hosted Hugging Face Space

`knowledge.md` and `personality.md` are not imported or read by any code here. Editing them does not change the chatbot from this repo.

To change a price, update `landingOffers.js`, the Stripe payment link, `knowledge.md`, and any terms text (`landing.json`, both legal pages).

## API
None used by this page for offers. `GET /api/offers` (public) and `POST /api/offer` (admin) exist (`routes/offerRoutes.js`, `models/Offer.js`), but no client code calls them.

## Data
`user.hasConsultation` hides the top booking button. No code sets it; it can only be changed directly in the database.

## Tests
None.

## Known gaps
- Check the other links in Stripe: several reuse the link ids of other offers' `paymentLinkTest` values. Amounts cannot be verified from the code.
- **Bug:** the `Footer.js` condition for the English link is always true, so French-region browsers see both legal links.
- Terms conflict: both legal pages say monthly programmes are payable within 30 days, pilots can be paid in two instalments, and monthly individual coaching needs 30 days' notice. `knowledge.md` and `pIndividualTermsSummary` say payable in advance; `knowledge.md` says no commitment.
- Booking URL in `Landing.js` differs from the one in `knowledge.md` and `personality.md`.
- Khôlle offers are missing from `knowledge.md`.
- `MentionsLegales.js` refers to a privacy charter section that does not exist in the app.
- Unused: `client/src/locales/offers.js`, `client/src/locales/{en,fr}/offers.json` content (the namespace is loaded but offer text comes from `landingOffers.js`), old price keys in `landing.json`, `components/Coupon.js`, the second `<PaymentDetails>` in `Landing.js`.
