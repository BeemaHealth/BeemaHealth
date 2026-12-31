import { formatUsd } from "@/lib/medication-pricing";

/**
 * Cash-pay list prices for compounded non-GLP-1 treatments: TRT
 * (enclomiphene), hairloss, ED, NAD+, and sermorelin.
 *
 * Kept separate from medication-pricing.ts on purpose: that file's whole
 * shape (1/3/6/12-month tiers, one-time promo code, tirz starter pack) is
 * built for the two GLP-1 medications. These products bill Monthly, with
 * an optional Quarterly plan, and have no promo code - forcing them into the
 * GLP-1 shape would mean every GLP-1 helper grows branches for products that
 * don't have a starter pack or coupon.
 *
 * FIRST PASS PRICING (2026-08-27, hairloss/ED expanded 2026-08-28): set at
 * roughly 1.5x landed cost (pharmacy + dispense + shipping + doctor's fee,
 * exactly as summed in the "Beema Health Pricing" cost sheet), charm-rounded. TRT,
 * hairloss, and ED costs come from that sheet. NAD+ and sermorelin have no
 * entry in that sheet at all - their prices are telehealth market-rate
 * estimates instead, cross-checked against Bask catalog price ranges
 * ($65-$240 for NAD+, $85-$264 for sermorelin variants), not derived from a
 * landed cost. Revisit both once real pharmacy costs exist. Dose does not
 * change price, matching the semaglutide/tirzepatide convention.
 *
 * TRT, NAD+, and sermorelin are PAUSED (2026-08-28, see
 * docs/features/treatment-pages.md) - their consts stay defined below but
 * are unused by any live route. Only Hairloss and ED are live.
 */

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export type SimpleQuarterlyPlan = {
  /** Prepaid total for the 3-month plan. */
  totalUsd: number;
  /** totalUsd / 3, for "~$X/mo" display. */
  monthlyEquivalentUsd: number;
  /** Dollars saved vs. paying the monthly rate for 3 months. */
  savingsUsd: number;
};

export type SimpleCompoundedPricing = {
  /**
   * 1-month cash-pay rate. For a product sold in several doses (tadalafil)
   * this is the lowest dose's price, i.e. the "starting at" figure.
   */
  monthlyUsd: number;
  /** Omitted when no quarterly SKU exists for this product (e.g. TRT). */
  quarterly?: SimpleQuarterlyPlan;
  /**
   * Set only when the price depends on dose (tadalafil): every dose's 1-month
   * and 3-month price, lowest dose first. `monthlyUsd` and `quarterly` then
   * describe the lowest dose.
   */
  doses?: readonly EdDosePlan[];
  /** Every-other-day explanation for ED pill plans; see edEveryOtherDayNote(). */
  pillScheduleNote?: string;
};

function quarterlyPlan(
  totalUsd: number,
  monthlyBaselineUsd: number,
): SimpleQuarterlyPlan {
  return {
    totalUsd,
    monthlyEquivalentUsd: roundMoney(totalUsd / 3),
    savingsUsd: roundMoney(monthlyBaselineUsd * 3 - totalUsd),
  };
}

/**
 * PAUSED 2026-08-28 - not selling TRT for now, and per the naming rule in
 * docs/features/treatment-pages.md, when it returns it must not be
 * marketed as "TRT" (enclomiphene is pharmacologically distinct - see the
 * "TRT vs enclomiphene" learn article). Kept defined, unused by any live
 * page, so the numbers aren't lost. Enclomiphene, Partell Pharmacy landed
 * cost (25mg, ceiling dose) $112.99 x1.5. No quarterly SKU in the cost sheet.
 */
export const TRT_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 169,
};

/**
 * Hairloss product catalog (restructured 2026-08-28 into Men/Women SKUs -
 * see the /hair-loss route and HAIR_SECTIONS in SiteHeader.tsx). Oral
 * Minoxidil is shared by both sexes (one product, one price).
 */

/**
 * Oral minoxidil, GoGoMeds, for both men and women. FDA-approved generic
 * medication, not compounded (confirmed with the pharmacy 2026-09-11, per
 * Matt) - approved to treat high blood pressure, used off-label for hair
 * loss. Cost-sheet-derived price at launch (monthly $65.99 x1.5 ~= $99,
 * quarterly $71.99 x1.5 ~= $109); repriced 2026-09-09 (per Matt) to $89/mo,
 * then repriced again the same day to a flat $29.67/mo with no quarterly SKU
 * - matching hairloss finasteride's pattern below. $29.67/mo clears the
 * "less than $1 a day" bar (see simplePerDaySentence()).
 */
export const HAIRLOSS_ORAL_MINOXIDIL_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 29.67,
};

/**
 * Finasteride 1mg oral, men only. Repriced 2026-09-03 (per Matt) to $29.67/mo -
 * under $1/day, called out on the oral finasteride page via
 * simplePerDaySentence(). No quarterly SKU.
 */
export const HAIRLOSS_FINASTERIDE_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 29.67,
};

/**
 * "Oral Hair Loss Compound (Women)", Partell - a second, distinct women's
 * oral product alongside plain oral minoxidil. The exact ingredient
 * difference from oral minoxidil is not yet confirmed with the pharmacy -
 * do not invent a clinical distinction in marketing copy beyond what's
 * confirmed. Cost sheet gave
 * quantity-based cost (qty 30/90/180), not monthly/quarterly - qty30
 * (~1 month supply) cost $96.49 x1.5, charm-rounded.
 */
export const HAIRLOSS_WOMENS_COMPOUND_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
};

/**
 * Topical spray with finasteride, Pharmacy Hub, men only. Monthly cost
 * $85.99 x1.5. Restructured 2026-09-13 (per Matt) into an interactive
 * 3-month/1-month picker on the "Transparent pricing" section: 3 months at
 * $249 total ($83/mo) is the default, 1 month at $129 is the explicit
 * alternate tab - see the `interactive` prop on `SimpleTreatmentPricingCard`.
 */
export const HAIRLOSS_TOPICAL_MEN_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 129,
  quarterly: quarterlyPlan(249, 129),
};

/**
 * Topical spray with biotin/melatonin (no finasteride), Pharmacy Hub, women
 * only. Monthly cost $83.99 x1.5. Restructured 2026-09-13 (per Matt) into an
 * interactive 3-month/1-month picker on the "Transparent pricing" section:
 * 3 months at $249 total ($83/mo) is the default, 1 month at $129 is the
 * explicit alternate tab - see the `interactive` prop on
 * `SimpleTreatmentPricingCard`.
 */
export const HAIRLOSS_TOPICAL_WOMEN_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 129,
  quarterly: quarterlyPlan(249, 129),
};

/**
 * ED product catalog (restructured 2026-08-28 into 3 named products - see
 * the /ed route). Tadalafil and sildenafil shared a landed-cost-derived price
 * at launch; repriced independently 2026-09-03 (per Matt) to $49.67/mo and
 * $43/mo respectively. The other combo SKU in the catalog ("Sildenafil
 * 50mg/Tadalafil 20mg/Oxytocin 125 IU ODT") is the live ED Mints product.
 * The older RDT combo is paused.
 */

/**
 * One dose of an ED tablet and its two plans. Source: Matt's ED pricing sheet
 * (Beema Price column), given 2026-10-27. This file's older ED numbers were
 * wrong and must not be treated as the source of truth; if a number here is
 * ever in doubt, ask Matt.
 */
export type EdDosePlan = {
  dose: string;
  monthly: { tablets: number; usd: number };
  quarterly: { tablets: number; usd: number };
  /**
   * True when the fill is meant to be taken about every other day, not daily
   * (2026-12-02, per Matt): 16 pills last the 1-month plan and 48 last the
   * 3-month plan. Plans without it (tadalafil 5mg, 30/90 pills) are daily.
   */
  everyOtherDay?: boolean;
};

/** Tadalafil (Health Warehouse), lowest dose first. */
export const ED_TADALAFIL_DOSE_PLANS: readonly EdDosePlan[] = [
  {
    dose: "5mg",
    monthly: { tablets: 30, usd: 89 },
    quarterly: { tablets: 90, usd: 149 },
  },
  {
    dose: "10mg",
    monthly: { tablets: 16, usd: 99 },
    quarterly: { tablets: 48, usd: 159 },
    everyOtherDay: true,
  },
  {
    dose: "20mg",
    monthly: { tablets: 16, usd: 149 },
    quarterly: { tablets: 48, usd: 249 },
    everyOtherDay: true,
  },
];

/** Sildenafil (Health Warehouse): 50mg and 100mg are the same price. */
export const ED_SILDENAFIL_DOSE_PLANS: readonly EdDosePlan[] = [
  {
    dose: "50mg or 100mg",
    monthly: { tablets: 16, usd: 89 },
    quarterly: { tablets: 48, usd: 129 },
    everyOtherDay: true,
  },
];

/**
 * Explains why the 16-pill (1-month) and 48-pill (3-month) fills are not
 * daily. Returns undefined when no plan is every-other-day. Counts come from
 * the plans, never retyped. Shown wherever those pill counts or plan prices
 * appear (plans popup, pricing FAQ).
 */
export function edEveryOtherDayNote(
  plans: readonly EdDosePlan[],
): string | undefined {
  const eod = plans.filter((p) => p.everyOtherDay);
  if (eod.length === 0) return undefined;
  const { monthly, quarterly } = eod[0];
  const scope =
    eod.length < plans.length
      ? `On the ${eod.map((p) => p.dose).join(" and ")} plans, the`
      : "The";
  return `${scope} 1-month plan includes ${monthly.tablets} pills and the 3-month plan includes ${quarterly.tablets}. They are not meant to be taken every day. Taken about every other day, or as directed by your provider, each plan lasts its full 1 or 3 months.`;
}

function edPricing(plans: readonly EdDosePlan[]): SimpleCompoundedPricing {
  const lowest = plans[0];
  const pillScheduleNote = edEveryOtherDayNote(plans);
  return {
    ...(pillScheduleNote ? { pillScheduleNote } : {}),
    monthlyUsd: lowest.monthly.usd,
    quarterly: quarterlyPlan(lowest.quarterly.usd, lowest.monthly.usd),
    ...(plans.length > 1 ? { doses: plans } : {}),
  };
}

/** Single-ingredient tadalafil: starting (lowest-dose) prices. */
export const ED_TADALAFIL_PRICING: SimpleCompoundedPricing = edPricing(
  ED_TADALAFIL_DOSE_PLANS,
);

/** Single-ingredient sildenafil. */
export const ED_SILDENAFIL_PRICING: SimpleCompoundedPricing = edPricing(
  ED_SILDENAFIL_DOSE_PLANS,
);

/**
 * Per-pill "starting at" price for the tadalafil/sildenafil oral tablets
 * (2026-09-03, per Matt) - used as the hero teaser instead of the monthly
 * rate, the same way ED Mints' hero teaser uses a quarterly-equivalent price
 * instead of the 1-month rate. Billing itself is unchanged (still the
 * monthly or quarterly plan above) - the "Transparent pricing" card and FAQ
 * keep showing the real monthly/quarterly numbers. Oral tablets only - ED
 * Mints (the combo products) are not priced per pill.
 */
export const ED_TADALAFIL_PER_PILL_USD = roundMoney(
  ED_TADALAFIL_DOSE_PLANS[0].quarterly.usd /
    ED_TADALAFIL_DOSE_PLANS[0].quarterly.tablets,
);
export const ED_SILDENAFIL_PER_PILL_USD = roundMoney(
  ED_SILDENAFIL_DOSE_PLANS[0].quarterly.usd /
    ED_SILDENAFIL_DOSE_PLANS[0].quarterly.tablets,
);

/** e.g. "$1.66/pill". */
export function formatPerPillStartingAt(amountUsd: number): string {
  return `${formatUsd(amountUsd)}/pill`;
}

/**
 * SUPERSEDED 2026-09-03 - the combo SKU moved off /ed onto its own
 * comparison page, /ed-mints (see ED_MINTS_RDT_PRICING below), with its own
 * dedicated Bask intake rather than sharing /ed's. Kept defined, unused by
 * any live route, so the old numbers aren't lost. Tadalafil + sildenafil
 * 12mg/60mg RDT combo, Pharmacy Hub. Monthly cost $85.39 x1.5; quarterly cost
 * ~$107.79 x1.5.
 */
export const ED_COMBO_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 129,
  quarterly: quarterlyPlan(159, 129),
};

/**
 * ED Mints: the live product is the ODT only (2026-12-30, per Matt). The
 * pharmacy hub no longer compounds the RDT, so that SKU is paused the same
 * way TRT is: the old price stays defined and unused by any live page.
 * Pricing from the "Tadalafil & Sildenafil combo's" cost sheet (2026-09-03):
 * $149/mo or $199 billed quarterly.
 */

/**
 * PAUSED 2026-12-30 - pharmacy hub no longer compounds the RDT. Kept
 * defined, unused by any live page, so the old numbers aren't lost.
 * Tadalafil + Sildenafil 12mg/60mg RDT (rapidly dissolving tablet).
 */
export const ED_MINTS_RDT_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
  quarterly: quarterlyPlan(199, 149),
};

/** Sildenafil 50mg/Tadalafil 20mg/Oxytocin 125 IU ODT (orally dissolving tablet). */
export const ED_MINTS_ODT_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
  quarterly: quarterlyPlan(199, 149),
};

/**
 * Live (relaunched 2026-09-16, per Matt) - used by /nad-plus. No cost-sheet
 * entry - market-rate estimate, cross-checked against Bask's own $65-$240
 * variant range. Revisit once a real pharmacy cost exists.
 *
 * Repriced the same day (per Matt) to an interactive 3-month/1-month picker
 * on the "Transparent pricing" section, matching the hair loss spray
 * pattern: 3 months at $439 total (~$146.33/mo) is the default tab, 1 month
 * at $199/mo is the explicit alternate tab - see the `interactive` prop on
 * `SimpleTreatmentPricingCard`. The hero leads with the $146.33/mo quarterly
 * rate via `formatSimpleQuarterlyStartingAt()`, same as ED Mints/hair loss
 * spray.
 */
export const NAD_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 199,
  quarterly: quarterlyPlan(439, 199),
};

/**
 * Live (relaunched 2026-09-17, per Matt). Repriced the same day (per Matt's
 * cost-sheet screenshot) into an interactive 3-month/1-month picker on the
 * "Transparent pricing" section, matching the NAD+/hair loss spray pattern:
 * 3 months at $597 total (~$199/mo, saving $150) is the default tab, 1
 * month at $249/mo is the explicit alternate tab - see the `interactive`
 * prop on `SimpleTreatmentPricingCard`. The hero leads with the $199/mo
 * quarterly rate via `formatSimpleQuarterlyStartingAt()`, same as ED
 * Mints/hair loss spray/NAD+.
 */
export const SERMORELIN_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 249,
  quarterly: quarterlyPlan(597, 249),
};

/**
 * MOTS-C (new 2026-11-02, per Matt's cost-sheet screenshot, the first
 * product on the Peptides nav dropdown). Interactive 3-month/1-month picker
 * like sermorelin/NAD+: 3 months (15 mL, quarterly) at $597 total (~$199/mo,
 * saving $240) is the default tab, 1 month (5 mL) at $279/mo is the explicit
 * alternate tab. The hero leads with the $199/mo quarterly rate via
 * `formatSimpleQuarterlyStartingAt()`.
 */
export const MOTS_C_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 279,
  quarterly: quarterlyPlan(597, 279),
};

/**
 * BPC-157 (new 2026-11-03, per Matt: "pricing is exactly the same as
 * MOTS-C"). Same interactive 3-month/1-month picker and the same numbers as
 * `MOTS_C_PRICING`, kept as its own constant so the two can diverge later.
 */
export const BPC_157_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 279,
  quarterly: quarterlyPlan(597, 279),
};

/**
 * BPC-157 capsules (new 2026-11-03). PLACEHOLDER pricing: the numbers mirror
 * `BPC_157_PRICING` (injections) until Matt confirms the capsule price from
 * his sheet. Its own constant so it can diverge without touching injections.
 */
export const BPC_157_CAPSULES_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 279,
  quarterly: quarterlyPlan(597, 279),
};

/**
 * BPC-157 / TB-500 / GHK-Cu blend (new 2026-11-03, per Matt: $329 for 1
 * month, $729 for 3 months). Interactive 3-month/1-month picker like the
 * other peptides; the hero leads with the ~$243/mo quarterly rate.
 */
export const BPC_TB500_GHK_CU_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 329,
  quarterly: quarterlyPlan(729, 329),
};

/**
 * GHK-Cu (new 2026-11-04, per Matt: $299 for 1 month, $597 for 3 months).
 * Interactive 3-month/1-month picker like the other peptides; the hero leads
 * with the ~$199/mo quarterly rate.
 */
export const GHK_CU_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 299,
  quarterly: quarterlyPlan(597, 299),
};

/**
 * Trazodone (new 2026-12-10, per Matt's cost sheet): FDA-approved generic
 * tablets, offered for sleep only (off-label). $89 for 30 tablets, $99 for
 * 90 tablets. 50 mg and 100 mg cost the same.
 */
export const TRAZODONE_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 89,
  quarterly: quarterlyPlan(99, 89),
};

/**
 * Women's HRT (launched 2026-12-29, prices per Matt's Beema price sheet). The
 * monthly figure is the 1-month price; the quarterly total is the 3-month
 * price. Cream products are priced from their lowest strength: estradiol
 * cream and the progesterone-combined creams are $149/mo at the lowest
 * strength and $199/mo at higher strengths. No quarterly total is listed for
 * the cream products yet (the sheet's quarterly rows repeat the monthly
 * figure), so they carry no quarterly plan.
 */
export const HRT_ESTRADIOL_TABLETS_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 129,
  quarterly: quarterlyPlan(159, 129),
};
export const HRT_ESTRADIOL_GEL_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 199,
  quarterly: quarterlyPlan(399, 199),
};
export const HRT_ESTRADIOL_VAGINAL_CREAM_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 169,
  quarterly: quarterlyPlan(269, 169),
};
export const HRT_ESTRADIOL_CREAM_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
};
export const HRT_PROGESTERONE_CAPSULES_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
  quarterly: quarterlyPlan(199, 149),
};
export const HRT_COMBINED_CREAM_PRICING: SimpleCompoundedPricing = {
  monthlyUsd: 149,
};

/** Short card headline, e.g. "$169/mo". */
export function formatSimpleStartingAt(
  pricing: SimpleCompoundedPricing,
): string {
  return `${formatUsd(pricing.monthlyUsd)}/mo`;
}

/**
 * Quarterly monthly-equivalent headline, e.g. "$66.33/mo" (2026-09-03, per
 * Matt - ED Mints' hero teaser leads with this instead of the 1-month rate,
 * since the 1-month rate reads as "the high price"). Falls back to
 * `formatSimpleStartingAt()` for a product with no quarterly plan.
 */
export function formatSimpleQuarterlyStartingAt(
  pricing: SimpleCompoundedPricing,
): string {
  if (!pricing.quarterly) return formatSimpleStartingAt(pricing);
  return `${formatUsd(pricing.quarterly.monthlyEquivalentUsd)}/mo`;
}

/**
 * "Less than $1 a day" callout, shown only when the monthly rate actually
 * clears that bar (30-day month). Returns undefined otherwise so callers
 * never render a false claim - e.g. tadalafil/sildenafil at $43-50/mo do not
 * qualify.
 */
export function simplePerDaySentence(
  pricing: SimpleCompoundedPricing,
): string | undefined {
  if (pricing.monthlyUsd / 30 >= 1) return undefined;
  return "Less than $1 a day.";
}

/**
 * Long-form single-treatment pricing sentence for FAQ / route body copy.
 * Mirrors compoundedMonthlyPricingSentence() in medication-pricing.ts, but
 * without any promo-code or starter-pack language, since these products
 * don't have either.
 *
 * Never says "billed monthly" - that billing-cadence detail isn't confirmed
 * for any of these products, quarterly plan or not (2026-09-11, per Matt).
 * State the price as given and let the quarterly line (when one exists)
 * speak for itself.
 */
export function simplePricingSentence(
  treatmentLabel: string,
  pricing: SimpleCompoundedPricing,
): string {
  const doses = pricing.doses;
  if (doses && doses.length > 1 && pricing.quarterly) {
    const q = pricing.quarterly;
    const list = (parts: string[]) =>
      parts.length > 1
        ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`
        : parts[0];
    const monthly = list(
      doses.map((d) => `${formatUsd(d.monthly.usd)}/month at ${d.dose}`),
    );
    const quarterly = list(
      doses.map((d) => `${formatUsd(d.quarterly.usd)} for ${d.dose}`),
    );
    return `${treatmentLabel} is ${monthly}. Quarterly plans are ${quarterly}, billed every 3 months (the ${doses[0].dose} plan works out to about ${formatUsd(q.monthlyEquivalentUsd)}/mo, saving ${formatUsd(q.savingsUsd)} vs. paying monthly). Both are all-inclusive cash-pay pricing with no separate platform membership fee.${pricing.pillScheduleNote ? ` ${pricing.pillScheduleNote}` : ""}`;
  }
  const monthlySentence = `${treatmentLabel} is ${formatUsd(pricing.monthlyUsd)}/month.`;
  if (!pricing.quarterly) {
    return `${monthlySentence} That's all-inclusive cash-pay pricing with no separate platform membership fee.`;
  }
  const q = pricing.quarterly;
  return `${monthlySentence} A quarterly plan is ${formatUsd(q.totalUsd)} total, billed every 3 months (about ${formatUsd(q.monthlyEquivalentUsd)}/mo, saving ${formatUsd(q.savingsUsd)} vs. paying monthly). Both are all-inclusive cash-pay pricing with no separate platform membership fee.${pricing.pillScheduleNote ? ` ${pricing.pillScheduleNote}` : ""}`;
}

/** Whitelist of every USD amount these 5 products' pricing can explain - mirrors listKnownPricingUsdAmounts() in medication-pricing.ts. */
export function listKnownSimpleTreatmentPricingUsdAmounts(): number[] {
  const amounts = new Set<number>();
  for (const pricing of [
    TRT_PRICING,
    HAIRLOSS_ORAL_MINOXIDIL_PRICING,
    HAIRLOSS_FINASTERIDE_PRICING,
    HAIRLOSS_WOMENS_COMPOUND_PRICING,
    HAIRLOSS_TOPICAL_MEN_PRICING,
    HAIRLOSS_TOPICAL_WOMEN_PRICING,
    ED_TADALAFIL_PRICING,
    ED_SILDENAFIL_PRICING,
    ED_COMBO_PRICING,
    ED_MINTS_RDT_PRICING,
    ED_MINTS_ODT_PRICING,
    NAD_PRICING,
    SERMORELIN_PRICING,
    MOTS_C_PRICING,
    BPC_157_PRICING,
    BPC_157_CAPSULES_PRICING,
    BPC_TB500_GHK_CU_PRICING,
    GHK_CU_PRICING,
    TRAZODONE_PRICING,
  ]) {
    amounts.add(roundMoney(pricing.monthlyUsd));
    if (pricing.quarterly) {
      amounts.add(roundMoney(pricing.quarterly.totalUsd));
      amounts.add(roundMoney(pricing.quarterly.monthlyEquivalentUsd));
      amounts.add(roundMoney(pricing.quarterly.savingsUsd));
    }
  }
  for (const plan of [
    ...ED_TADALAFIL_DOSE_PLANS,
    ...ED_SILDENAFIL_DOSE_PLANS,
  ]) {
    amounts.add(plan.monthly.usd);
    amounts.add(plan.quarterly.usd);
  }
  return [...amounts].sort((a, b) => a - b);
}
