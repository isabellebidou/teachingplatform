import { timingSafeEqual } from "node:crypto";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const TOKEN_HEADER = "x-csrf-token";

export default function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const expected = req.session?.csrfToken;
  const supplied = req.get(TOKEN_HEADER);
  if (
    typeof expected !== "string" ||
    typeof supplied !== "string" ||
    expected.length !== supplied.length ||
    expected.length > 128
  ) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }

  const expectedBytes = Buffer.from(expected, "utf8");
  const suppliedBytes = Buffer.from(supplied, "utf8");
  if (
    expectedBytes.length !== suppliedBytes.length ||
    !timingSafeEqual(expectedBytes, suppliedBytes)
  ) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }

  next();
}
