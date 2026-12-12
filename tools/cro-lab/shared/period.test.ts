import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DATA_FROM,
  customPeriod,
  customRange,
  isPeriod,
  periodRange,
} from "./period.ts";

const today = "2026-12-12";

test("presets count back from today, including today", () => {
  assert.deepEqual(periodRange("1", today), { from: today, to: today });
  assert.deepEqual(periodRange("7", today), { from: "2026-12-06", to: today });
  assert.deepEqual(periodRange("all", today), { from: DATA_FROM, to: today });
});

test("a picked range keeps both ends, in either click order", () => {
  const period = customPeriod("2026-12-07", "2026-12-01");
  assert.deepEqual(periodRange(period, today), {
    from: "2026-12-01",
    to: "2026-12-07",
  });
  assert.ok(isPeriod(period));
});

test("stored values that are not a real range are rejected", () => {
  for (const bad of [
    "",
    "5",
    "2026-12-07..2026-12-01",
    "2026-02-30..2026-03-01",
    "2026-12-01",
    "<script>..2026-12-01",
    "../../etc/passwd",
    "1; DROP TABLE rows",
  ]) {
    assert.equal(isPeriod(bad), false, bad);
    assert.equal(customRange(bad), null, bad);
  }
});
