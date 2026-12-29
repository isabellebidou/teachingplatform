// Server-side limits on paid services. Each check and count is one database update,
// so parallel requests cannot slip past a limit.
import mongoose from "mongoose";
import User from "../models/User.js";

const GUEST_DAILY_AI = 5; // also applies to unknown user types
const DAILY_AI = { student: 30, teacher: 30 };
const DAILY_RECORDINGS = 10;
const STORED_RECORDINGS = 10; // protects bucket storage
const RECORDING_TYPES = ["student", "teacher", "admin"];

const today = () => new Date().toISOString().slice(0, 10); // UTC

// Counts one use of today's allowance. Returns false when it is used up.
async function takeDaily(field, id, limit) {
  const day = today();
  await User.updateOne(
    { _id: id, [`${field}.day`]: { $ne: day } },
    { [field]: { day, count: 0 } },
  );
  const { modifiedCount } = await User.updateOne(
    { _id: id, [`${field}.count`]: { $lt: limit } },
    { $inc: { [`${field}.count`]: 1 } },
  );
  return modifiedCount === 1;
}

export async function limitAiRequests(req, res, next) {
  const { id, type } = req.user;
  if (type === "admin") return next();

  try {
    if (!(await takeDaily("aiUsage", id, DAILY_AI[type] ?? GUEST_DAILY_AI))) {
      return res.status(429).json({ error: "Daily limit reached" });
    }
    next();
  } catch (err) {
    console.error("Usage limit check failed:", err.name);
    res.status(500).json({ error: "Could not check usage limit" });
  }
}

export function requireRecordingAccess(req, res, next) {
  if (!RECORDING_TYPES.includes(req.user.type)) {
    return res.status(403).json({ error: "Recording is not available" });
  }
  next();
}

// Returns null when a recording is allowed, otherwise the limit reached.
export async function reserveRecording({ id, type }) {
  if (type === "admin") return null;

  const stored = await mongoose.model("audios").countDocuments({ _user: id });
  if (stored >= STORED_RECORDINGS) return "stored";

  const allowed = await takeDaily("recordingUsage", id, DAILY_RECORDINGS);
  return allowed ? null : "daily";
}

export async function releaseRecording({ id, type }) {
  if (type === "admin") return;
  await User.updateOne({ _id: id }, { $inc: { "recordingUsage.count": -1 } });
}
