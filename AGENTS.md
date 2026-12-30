# AGENTS.md

Izzy Speak English: an English practice platform. Node 22 / Express 4 / MongoDB at the root, React 18 (Create React App) in `client/`, word stress analysis in `stress_engine/`.

Features and architecture: [docs/spec.md](docs/spec.md). Read only the area file you need.

## Project rules

- Keep it simple; work in small steps and check each one.
- Reproduce a bug and prove its root cause before fixing it. Do not guess.
- Keep modules short. Never overengineer.
- No emojis in code or logs (some existing logs still have them; do not add more).
- Keep `README.md` concise.

## Safety

- `config/dev.js` holds real credentials and is git-ignored. Do not read, print or commit it, or any `.env` file.
- Every seed script **deletes and replaces** its collection. Never run one unless the user asks and the database is their own, not production.

## Set up

Node 22 (`.nvmrc`). Run from the repo root:

```sh
npm install
node node_modules/ffmpeg-static/install.js   # only if npm blocked install scripts
(cd client && npm install --legacy-peer-deps)
```

Then the user copies `config/dev.example.js` to `config/dev.js` and fills it in with their own MongoDB, Google OAuth, S3, OpenAI and ElevenLabs accounts. Tests do not need it.

## Run

```sh
npm run dev      # API (nodemon, port 8000) and client (http://localhost:3000)
npm run server   # API only
npm run client   # client only
```

The client proxies `/api/` and `/auth/google` to port 8000 (`client/src/setupProxy.js`). Without `NODE_ENV=production`, the server reads `config/dev.js`.

New accounts are guests. To make the first admin, sign in once, then set `type` to `admin` on that record in the `users` collection.

## Test

```sh
npm test              # test/*/*.test.js and stress_engine tests; CI runs this
npm run test:limits   # end-to-end limits; downloads a MongoDB binary on first run
```

- `npm test` needs no database, network or `config/dev.js`. Error logs from failure-path tests are expected; check the pass/fail summary.
- One file: `NODE_ENV=production node --test test/security/csrf.test.js`
- New tests go one folder deep (`test/<area>/name.test.js`) or `npm test` will not find them.
- CI (`.github/workflows/test.yml`) runs `npm ci` and `npm test` only. It does not run `test:limits` or build the client.
- The client has no tests. After client changes, run `(cd client && npm run build)`.

## Update

**Code.** Server routes are registered in `index.js`. Each file in `routes/` exports a function taking `app`. `routes/exerciceRoutes.js` is deliberately not mounted.

**Dependencies.** Use `npm install <package>` at the root, or `(cd client && npm install <package> --legacy-peer-deps)`. Commit the matching `package-lock.json`, then run `npm test` (and the client build for client changes).

**Content.** Edit the data in `seeds/data/`, then reseed (destructive, see Safety). Editing a data file alone does not change the database.

| Script | Data in `seeds/data/` | Replaces |
|--------|-----------------------|----------|
| `node seeds/seedscripts.js` | `scripts.js` | sentences to record |
| `node seeds/grammar.seed.js` | `grammar.data.js`, `grammar.rule.js` | grammar topics (only A1 is loaded) |
| `node seeds/faqSeedScript.js` | `faqSeed.js` | FAQs |
| `node seeds/articleSeedScript.js` | `articleSeed.js` | articles |
| `node seeds/levels.seed.js` | inline in the script | levels |
| `node seeds/themes.seed.js` | `themes.data.js` | themes (used by the unmounted exercise routes) |

`docs/SEEDINDSCRIPTS.md` is out of date; follow this table.

**Docs.** When a feature changes, update its file in `docs/specs/` in the same change. When adding or removing a feature, also update `docs/specs/modules.md` and `docs/spec.md`. Update this file if set up, run or test commands change.

## Deploy

- Set `NODE_ENV=production` and the environment variables named in `config/prod.js`. A new setting goes in both `config/prod.js` and `config/dev.example.js`.
- Build the client, then `npm start`. In production Express serves `client/build` and redirects to HTTPS.
- The Google redirect URI is `<CALLBACK>/auth/google/callback`.
- `nixpacks.toml` sets the start command (`npm start`). The repo has no deploy workflow.
