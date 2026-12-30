# Content

Articles, FAQs, useful links, videos and star reviews stored in MongoDB, mostly shown on the landing page.

## Behaviour
- Articles: landing list, full page at `/articles/:slug` (English or French slug). Only `published: true` is served.
- FAQs: list on the landing page and `/faq/list`; admins add them with a form (landing page, `/faq/add`).
- Videos: player at the top of the landing page; autoplays muted, newest first, then loops through the list.
- Reviews: public list; a signed-in user (any role) sees "leave a review" until `user.hasReviews` is true.
- Links: API only, no UI.

## Code
- Routes: `routes/{article,faq,link,video,starReview}Routes.js`
- Models: `models/{Article,Faq,Link,Video,StarReview}.js`
- UI in `client/src/components/`: `articles/{ArticlesLinks,ArticlePage}.js`, `faqs/{FaqList,FaqForm}.js`, `VideoPlayer.js`, `StarReview.js`, `starreviews/StarReviewList.js`

## API
| Method | Path | Access |
|--------|------|--------|
| GET | `/api/articles`, `/api/articles/:slug` | public |
| POST | `/api/article` | admin |
| GET | `/api/faqs` | public |
| POST | `/api/faq` | admin |
| GET | `/api/links` | public |
| POST | `/api/link` | admin |
| GET | `/api/videos`, `/api/video-url/:id` (10-minute S3 URL) | public |
| GET | `/api/starreviews` | public |
| POST | `/api/starreview` `{ name, number, comment }` | signed in |

## Data
- Localized `{ en, fr }`: article `slug`, `title`, `excerpt`, `sections[].{heading,body,items}` (body and items are string arrays); FAQ `question`, `answer`.
- Video: `title`, `topic`, `s3Key`, `videoPath`, `mimeType`. No upload route or seed: add the S3 object and the record by hand (`video_process.md` covers producing the video).
- StarReview: `name`, `number` (1 to 5), `comment`, `dateSent`, `_user`. Test: `test/reviews/starreview.test.js`.

## Seeds
Each deletes the whole collection, then inserts. Never run against data you want to keep.
- `seeds/articleSeedScript.js` with `seeds/data/articleSeed.js`
- `seeds/faqSeedScript.js` with `seeds/data/faqSeed.js`

No seeds for links, videos or reviews.

## Tests
No tests target these routes.

## Known gaps
- `POST /api/starreview` accepts only a whole `number` from 1 to 5; the list clamps older stored values.
- No server limit of one review per user; `GET /api/starreviews` exposes `_user` ids.
- Review popup submits with zero stars (the button only looks disabled) and does not refresh the list or user.
- Article list shows the slug as the title (`ArticlesLinks.js`).
- No admin UI for articles or links, and no edit or delete routes for any content type here.
- `client/src/components/OralExamsPitfalls.js` is unused (a hardcoded copy of an article).
- `submitLink` in `client/src/actions/index.js` posts to `/api/links`; the route is `/api/link`.
