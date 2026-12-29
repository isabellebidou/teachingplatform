# Izzy Speak English

Knowing the grammar is one thing. Being understood when you speak is another.

Izzy Speak English is a practice platform for people who need English that works out loud: professionals preparing meetings, presentations and interviews, and students preparing oral exams. It was designed by an English teacher and developer based in Paris, and it sits alongside one-to-one coaching and corporate workshops.

[Visit the platform](https://teachingplatform-production-0545.up.railway.app/) (in English and French)

## What you can do

- **Hear where the stress falls.** Clear rules for English word stress, with audio examples. Why is it a *REcord* but to *reCORD*?
- **Record yourself.** Read a sentence aloud and see which words came through and where your stress slipped.
- **Practise grammar.** Pick a topic, read the rule, fill the gaps and get your score.
- **Improve your writing.** Submit a short text and receive corrections with explanations.
- **Go further.** Read articles and FAQs, watch videos, and book a free consultation.

Grammar practice and the stress guide are open to everyone. Recording is reserved for enrolled students.

## For developers

React 18, Express 4, MongoDB, Google sign-in, AWS S3, OpenAI and ElevenLabs.

### You need

- Node 22
- Your own MongoDB database
- Your own Google OAuth client, S3 bucket, OpenAI key and ElevenLabs key

### Set up

```sh
npm install
node node_modules/ffmpeg-static/install.js   # only if your npm blocks install scripts
(cd client && npm install --legacy-peer-deps)
cp config/dev.example.js config/dev.js       # then fill it in
```

### Load sample content

Each script **deletes and replaces** its collection. Run them only on a new database of your own.

```sh
node seeds/seedscripts.js        # sentences to record
node seeds/grammar.seed.js       # grammar topics
node seeds/faqSeedScript.js
node seeds/articleSeedScript.js
```

Stop each script with Ctrl+C once it has finished, if it does not exit by itself.

### Run

```sh
npm run dev
```

The app is at http://localhost:3000 and the API at port 8000.

New accounts are guests. To become admin on your own copy, sign in once, then set `type` to `admin` on your record in the `users` collection. An admin can then set other users to `student` or `teacher`.

### Test

```sh
npm test               # access control, limits, stress engine; also run by CI
npm run test:limits    # end-to-end limits; downloads a throwaway MongoDB on first run
```

### Limits

| User | AI requests per day | Recordings |
|------|---------------------|------------|
| Guest | 5 | none |
| Student, teacher | 30 | 10 stored, 10 uploads per day |
| Admin | unlimited | unlimited |

### Production

Set `NODE_ENV=production` and provide the settings as environment variables. Their names are listed in `config/prod.js`. Build the client with `npm run build`, then `npm start`. The Google redirect URI is `<CALLBACK>/auth/google/callback`.
