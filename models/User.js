import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema({
  googleId: String,
  firstName: String,
  lastName: String,
  avatar: String,
  numberOfDocuments: { type: Number, default: 0 },
  numberOfRecordings: { type: Number, default: 0 },
  aiUsage: { day: String, count: Number },
  recordingUsage: { day: String, count: Number },
  type: { type: String, default: "guest" },
  email: String,
  hasReviews: { type: Boolean, default: false },
  hasConsultation:{type: Boolean, default: false},
  consultationDate:{type:Date, default: null},
  level: String,
  language: { type: String, default: "en" }
});

// Export safely to avoid OverwriteModelError
export default mongoose.models.users || mongoose.model("users", userSchema);