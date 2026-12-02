import { describe, expect, it } from "vitest";
import {
  ED_SILDENAFIL_DOSE_PLANS,
  ED_SILDENAFIL_PRICING,
  ED_TADALAFIL_DOSE_PLANS,
  ED_TADALAFIL_PRICING,
  edEveryOtherDayNote,
  simplePricingSentence,
} from "../simple-treatment-pricing";
import {
  SILDENAFIL_PRICING,
  TADALAFIL_PRICING,
} from "@/landing-variants/sexual-health/pricing";

describe("ED every-other-day pill note", () => {
  it("explains 16 and 48 pills for sildenafil", () => {
    const note = edEveryOtherDayNote(ED_SILDENAFIL_DOSE_PLANS)!;
    expect(note).toContain("16 pills");
    expect(note).toContain("48");
    expect(note).toMatch(/not meant to be taken every day/);
    expect(note).toMatch(/every other day/);
  });

  it("limits the tadalafil note to the 10mg and 20mg plans (5mg is daily)", () => {
    const note = edEveryOtherDayNote(ED_TADALAFIL_DOSE_PLANS)!;
    expect(note).toMatch(/^On the 10mg and 20mg plans/);
    expect(note).not.toContain("5mg");
    expect(ED_TADALAFIL_DOSE_PLANS[0].everyOtherDay).toBeUndefined();
  });

  it("appears in the pricing FAQ sentence and the plans popup data", () => {
    for (const [pricing, label] of [
      [ED_SILDENAFIL_PRICING, "Sildenafil"],
      [ED_TADALAFIL_PRICING, "Tadalafil"],
    ] as const) {
      expect(simplePricingSentence(label, pricing)).toContain(
        pricing.pillScheduleNote!,
      );
    }
    expect(SILDENAFIL_PRICING.pillScheduleNote).toBeTruthy();
    expect(TADALAFIL_PRICING.pillScheduleNote).toBeTruthy();
  });
});
