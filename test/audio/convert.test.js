import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { convertWebmToWav } from "../../services/convertWebmToWav.js";

const webm = fs.readFileSync(new URL("../../test.webm", import.meta.url));

test("two uploads in the same millisecond both convert", { timeout: 20000 }, async (t) => {
  t.mock.method(Date, "now", () => 1);

  const wavs = await Promise.all([convertWebmToWav(webm), convertWebmToWav(webm)]);

  for (const wav of wavs) assert.equal(wav.toString("ascii", 0, 4), "RIFF");
});
