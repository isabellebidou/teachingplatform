// Server-side limits on paid services. Each check and count is one database update,
// so parallel requests cannot slip past a limit.
import User from "../models/User.js";

const GUEST_DAILY_AI = 5; // also applies to unknown user types
const DAILY_AI = { student: 30, teacher: 30 };
const MAX_RECORDINGS = 10;
const RECORDING_TYPES = ["student", "teacher", "admin"];

export async function limitAiRequests(req, res, next) {
  const { id, type } = req.user;
  if (type === "admin") return next();

  const day = new Date().toISOString().slice(0, 10); // UTC
  try {
    await User.updateOne(
      { _id: id, "aiUsage.day": { $ne: day } },
      { aiUsage: { day, count: 0 } },
    );
    const { modifiedCount } = await User.updateOne(
      { _id: id, "aiUsage.count": { $lt: DAILY_AI[type] ?? GUEST_DAILY_AI } },
      { $inc: { "aiUsage.count": 1 } },
    );
    if (!modifiedCount) {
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

// Returns false when the user has no recording left.
export async function reserveRecording({ id, type }) {
  const filter = { _id: id };
  // $not also matches old records that have no counter yet.
  if (type !== "admin") filter.numberOfRecordings = { $not: { $gte: MAX_RECORDINGS } };
  const { modifiedCount } = await User.updateOne(filter, {
    $inc: { numberOfRecordings: 1 },
  });
  return modifiedCount === 1;
}

export async function releaseRecording({ id }) {
  await User.updateOne({ _id: id }, { $inc: { numberOfRecordings: -1 } });
}
