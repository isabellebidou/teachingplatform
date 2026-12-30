# Users, dashboards, admin and settings

Personal data form, the signed-in user's pages, the admin user list, and the language setting.

## Behaviour

- `/dashboard` (`UserDashboard`): pick a sentence, record, list recordings. See [audio-recording.md](audio-recording.md). Guests can open it but cannot upload.
- `/board` (`UserBoard`): writing feedback form. See [writing-feedback.md](writing-feedback.md). Hidden from the guest menu, but the route admits any signed-in user.
- `/userdata`, `/userdata/new`, `/userdata/edit`: personal data view and forms. No menu link; URL only. Only `fname`, `lname`, `dob` are stored.
- `/users` and `/admin` (same `AdminDashboard` component, `UserList`): admin sets each user's `type` and `level` (A1-C2 or unset) and sees activity flags.
- Settings popup (language button in the header): saves `en` or `fr`; `App.js` then switches i18n. See [localization.md](localization.md).
- `level` also filters `GET /api/grammarTopics`; see [grammar-topics.md](grammar-topics.md).

## Code

- Server: `routes/usersRoutes.js`, `routes/userDataRoutes.js`, `routes/settingsRoutes.js`
- Client (`client/src/components/`): `AdminDashboard.js`, `users/UserList.js`, `UserData.js`, `userData/` (forms, `formFields.js`), `UserDashboard.js`, `UserBoard.js`, `Settings.js`
- State: `client/src/actions/index.js`, reducers `usersReducer.js`, `userDataReducer.js`

## API

| Method and path | Access |
|---|---|
| GET `/api/users_all` | admin |
| PUT `/api/users/:id` (`type`, `level` only) | admin |
| GET `/api/users_allold` | admin; unused by the client |
| GET `/api/user_data` (own) | signed in |
| GET `/api/user_data/:id`, `/api/user_data/name/:id` | admin; unused by the client |
| POST `/api/userdata`, `/api/userdata/edit` (own) | signed in |
| POST `/api/settings` (`language`) | signed in |

All writes need the CSRF token ([auth.md](auth.md)).

## Data

- `models/User.js`: see [auth.md](auth.md). `hasReviews` is set when a star review is posted.
- `models/UserData.js` (collection `userdatas`): `fname`, `lname`, `dob`, `_user`.

## Tests

`test/security/s1-admin-access.test.js`, `s5-other-users-data.test.js` (access control only; no tests for settings, data forms or client).

## Known gaps

- `formFields.js` asks many health questions (leftovers from another product) that the schema silently drops.
- The consent checkbox cannot be revoked once ticked (`consent` is set from `e.target.value`), and the server does not check consent.
- The edit form calls `preventDefault` to keep field values out of the URL, then returns to `/userdata`. A failed save shows no error.
- `POST /api/userdata` allows several records per user; edit updates only one.
- `UserList` does not refetch or update the store after Save, so the select shows the old value until reload.
- `PUT /api/users/:id` and `/api/settings` accept any string (no enum); an admin can demote themselves.
- `/api/user_data/name/:id` selects a `name` field that does not exist.
- `hasConsultation`, `consultationDate` and `numberOfDocuments` are displayed but no route writes them.
- `userData/UserDataList.js` and `Buttonsnew.js` are not imported anywhere.
