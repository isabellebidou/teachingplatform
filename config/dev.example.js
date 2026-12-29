// Copy this file to config/dev.js and fill in your own accounts.
// config/dev.js is ignored by Git: never commit it.
export default {
  // MongoDB: your own database
  mongoURI: "mongodb://127.0.0.1:27017/teachingplatform",
  // any long random string, used to sign the session cookie
  cookieKey: "",

  // Google OAuth client. Authorised redirect URI:
  // http://localhost:3000/auth/google/callback
  googleClientID: "",
  googleClientSecret: "",
  callBack: "http://localhost:3000",

  // AWS S3: stores recordings, videos and documents
  accessKeyId: "",
  awsSecretAccessKey: "",
  awsRegion: "eu-west-3", // required: the server does not start without it
  bucketName: "",

  // AI services
  openaiKey: "", // writing feedback
  elevenLabsSpeechToTextKey: "", // transcription of recordings

  // optional
  VOWEL_QUALITY_URL: "",
  newUserWebhookUrlRailway: "",
};
