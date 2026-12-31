import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import {
  BPC_157_CAPSULES_PRICING,
  BPC_157_PRICING,
  BPC_TB500_GHK_CU_PRICING,
  ED_MINTS_ODT_PRICING,
  ED_SILDENAFIL_PRICING,
  ED_TADALAFIL_PRICING,
  GHK_CU_PRICING,
  HAIRLOSS_FINASTERIDE_PRICING,
  HAIRLOSS_ORAL_MINOXIDIL_PRICING,
  HAIRLOSS_TOPICAL_MEN_PRICING,
  HAIRLOSS_TOPICAL_WOMEN_PRICING,
  MOTS_C_PRICING,
  NAD_PRICING,
  SERMORELIN_PRICING,
  type SimpleCompoundedPricing,
} from "@/lib/simple-treatment-pricing";
import {
  COMPOUNDED_SEMAGLUTIDE_PRICING,
  COMPOUNDED_TIRZEPATIDE_PRICING,
  formatUsd,
  getPlan,
} from "@/lib/medication-pricing";

/**
 * Promotional events, coupon offers and the pricing wording built from them.
 * Shared by the landing variants, FAQ answers (and so FAQ JSON-LD) and tests,
 * so a price or code is only ever written once.
 *
 * Coupon amounts and codes come from Matt's Black Friday coupon table
 * (2026-11-19). Regular plan totals are read from the pricing module; only
 * the promotional discount lives here. Patients type the code at Bask
 * checkout (nothing is auto-applied, nothing is stored).
 */

/** Static end label. No countdown timer: the no-pressure copy rules apply. */
export const BLACK_FRIDAY_ENDS_LABEL = "December 1";

/**
 * A promotional event (Black Friday, Cyber Monday, Christmas) that reuses the
 * same offers, codes and layout. The event only changes the name shown in
 * headlines and copy, the end date, and the gradient on the name. Event
 * variants wrap a Black Friday variant with `withPromoEvent`.
 */
export type PromoEventId =
  | "black-friday"
  | "cyber-monday"
  | "christmas"
  | "holiday";

export type PromoEvent = {
  id: PromoEventId;
  name: string;
  /** Shown as "through {endsLabel}". */
  endsLabel: string;
  /** Tailwind gradient classes for the event name. */
  gradient: string;
};

const BF_GOLD_GRADIENT =
  "bg-gradient-to-r from-[color-mix(in_oklab,var(--primary)_40%,var(--foreground))] to-primary";

export const PROMO_EVENTS: Record<PromoEventId, PromoEvent> = {
  "black-friday": {
    id: "black-friday",
    name: "Black Friday",
    endsLabel: BLACK_FRIDAY_ENDS_LABEL,
    gradient: BF_GOLD_GRADIENT,
  },
  "cyber-monday": {
    id: "cyber-monday",
    name: "Cyber Monday",
    endsLabel: "December 1",
    gradient: BF_GOLD_GRADIENT,
  },
  christmas: {
    id: "christmas",
    name: "Christmas",
    // Matt gave no Christmas end date (2026-11-20); confirm before launch.
    endsLabel: "December 25",
    gradient: BF_GOLD_GRADIENT,
  },
  holiday: {
    id: "holiday",
    name: "Holiday",
    endsLabel: "January 31",
    gradient: BF_GOLD_GRADIENT,
  },
};

export type BlackFridayPlan = {
  label: string;
  regularUsd: number;
  dealUsd: number;
};

export type BlackFridayOffer = {
  /** Short product name, e.g. "semaglutide". */
  product: string;
  discountUsd: number;
  code: string;
  /** What the discount applies to, e.g. "the 3-month plan". */
  appliesTo: string;
  /** Plans the code discounts: regular and discounted prepaid total each. */
  plans?: readonly BlackFridayPlan[];
  /**
   * Lead with the monthly cost after the coupon (the first plan's deal price
   * divided by its months), with the prepaid total as supporting detail.
   */
  monthlyFocus?: boolean;
};

function threeMonth(
  pricing:
    | typeof COMPOUNDED_SEMAGLUTIDE_PRICING
    | typeof COMPOUNDED_TIRZEPATIDE_PRICING,
) {
  return getPlan(pricing, 3).totalUsd;
}

function glpOffer(
  product: string,
  discountUsd: number,
  code: string,
  regularUsd: number,
): BlackFridayOffer {
  return {
    product,
    discountUsd,
    code,
    appliesTo: "the 3-month plan",
    monthlyFocus: true,
    plans: [
      {
        label: "3-month plan",
        regularUsd,
        dealUsd: regularUsd - discountUsd,
      },
    ],
  };
}

function edMintsPlans(discountUsd: number): readonly BlackFridayPlan[] {
  const q = ED_MINTS_ODT_PRICING.quarterly;
  const plans: BlackFridayPlan[] = [];
  if (q)
    plans.push({
      label: "3-month plan",
      regularUsd: q.totalUsd,
      dealUsd: q.totalUsd - discountUsd,
    });
  plans.push({
    label: "1-month plan",
    regularUsd: ED_MINTS_ODT_PRICING.monthlyUsd,
    dealUsd: ED_MINTS_ODT_PRICING.monthlyUsd - discountUsd,
  });
  return plans;
}

export const BLACK_FRIDAY_OFFERS = {
  semaglutide: glpOffer(
    "semaglutide",
    300,
    "BeemaHealth300offSema3M",
    // Regular 3-month price for the Black Friday offer is 3 x the monthly
    // rate ($597, per Matt 2026-11-19), not the multi-month plan total.
    COMPOUNDED_SEMAGLUTIDE_PRICING.monthlyUsd * 3,
  ),
  tirzepatide: glpOffer(
    "tirzepatide",
    200,
    "BeemaHealth200offTirz3M",
    threeMonth(COMPOUNDED_TIRZEPATIDE_PRICING),
  ),
  edMints: {
    product: "ED Mints",
    discountUsd: 50,
    code: "BeemaHealth50offEdMints",
    appliesTo: "eligible ED Mints orders",
    monthlyFocus: true,
    plans: edMintsPlans(50),
  },
  // Lowest-dose plans; "All doses and plans" shows every dose with the coupon.
  sildenafil: simpleOffer(
    "sildenafil",
    30,
    "BeemaHealth30offSildenafil",
    ED_SILDENAFIL_PRICING,
  ),
  tadalafil: simpleOffer(
    "tadalafil",
    30,
    "BeemaHealth30offTadalafil",
    ED_TADALAFIL_PRICING,
  ),
} as const satisfies Record<string, BlackFridayOffer>;

export function roundUsd(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * Offer for a simple (monthly plus optional 3-month) product. `only` limits
 * the coupon to one plan (the BPC codes are plan specific); otherwise the
 * discount is shown on every plan the product sells.
 */
function simpleOffer(
  product: string,
  discountUsd: number,
  code: string,
  pricing: SimpleCompoundedPricing,
  only?: "1-month" | "3-month",
): BlackFridayOffer {
  const plans: BlackFridayPlan[] = [];
  const q = pricing.quarterly;
  if (q && only !== "1-month")
    plans.push({
      label: "3-month plan",
      regularUsd: q.totalUsd,
      dealUsd: roundUsd(q.totalUsd - discountUsd),
    });
  if (only !== "3-month")
    plans.push({
      label: "1-month plan",
      regularUsd: pricing.monthlyUsd,
      dealUsd: roundUsd(pricing.monthlyUsd - discountUsd),
    });
  return {
    product,
    discountUsd,
    code,
    appliesTo: `eligible ${product} orders`,
    monthlyFocus: true,
    plans,
  };
}

/**
 * Oral finasteride and minoxidil are sold only as a 3-month plan (3 x the
 * listed monthly rate, $89 per Matt 2026-11-19), so the offer has that plan
 * only: $89 less the code.
 */
function threeMonthOnlyOffer(
  product: string,
  discountUsd: number,
  code: string,
  pricing: SimpleCompoundedPricing,
): BlackFridayOffer {
  const regularUsd = Math.round(pricing.monthlyUsd * 3);
  return {
    product,
    discountUsd,
    code,
    appliesTo: `the 3-month ${product} plan`,
    monthlyFocus: true,
    plans: [
      {
        label: "3-month plan",
        regularUsd,
        dealUsd: regularUsd - discountUsd,
      },
    ],
  };
}

/**
 * Black Friday offers for the nationwide product pages (codes from Matt,
 * 2026-11-19). MOTS-C, BPC-157 and GHK-Cu amounts are taken from their code
 * names ($100, $50 monthly / $100 quarterly, $100).
 */
export const BLACK_FRIDAY_PRODUCT_OFFERS = {
  finasteride: threeMonthOnlyOffer(
    "finasteride",
    20,
    "BeemaHealth20offHairPills",
    HAIRLOSS_FINASTERIDE_PRICING,
  ),
  minoxidil: threeMonthOnlyOffer(
    "oral minoxidil",
    20,
    "BeemaHealth20offHairPills",
    HAIRLOSS_ORAL_MINOXIDIL_PRICING,
  ),
  hairSprayMen: simpleOffer(
    "hair loss spray",
    40,
    "BeemaHealth40offHairSpray",
    HAIRLOSS_TOPICAL_MEN_PRICING,
  ),
  hairSprayWomen: simpleOffer(
    "hair loss spray",
    40,
    "BeemaHealth40offHairSpray",
    HAIRLOSS_TOPICAL_WOMEN_PRICING,
  ),
  nad: simpleOffer("NAD+", 50, "BeemaHealth50offNAD", NAD_PRICING),
  sermorelin: simpleOffer(
    "sermorelin",
    100,
    "BeemaHealth100offSermorelin",
    SERMORELIN_PRICING,
    "3-month",
  ),
  motsC: simpleOffer("MOTS-C", 100, "BeemaMOTS100off", MOTS_C_PRICING),
  ghkCu: simpleOffer("GHK-Cu", 100, "BeemaHealthghk100off", GHK_CU_PRICING),
  /** Quarterly code first: it is the headline offer. */
  bpc157: [
    simpleOffer(
      "BPC-157",
      100,
      "BH100offBPCQuarterly",
      BPC_157_PRICING,
      "3-month",
    ),
    simpleOffer("BPC-157", 50, "BH50offBPCMonthly", BPC_157_PRICING, "1-month"),
  ],
  bpc157Capsules: [
    simpleOffer(
      "BPC-157 capsules",
      100,
      "BH100offBPCQuarterly",
      BPC_157_CAPSULES_PRICING,
      "3-month",
    ),
    simpleOffer(
      "BPC-157 capsules",
      50,
      "BH50offBPCMonthly",
      BPC_157_CAPSULES_PRICING,
      "1-month",
    ),
  ],
  bpcTb500GhkCu: [
    simpleOffer(
      "BPC-157 / TB-500 / GHK-Cu",
      100,
      "BH100offBPCQuarterly",
      BPC_TB500_GHK_CU_PRICING,
      "3-month",
    ),
    simpleOffer(
      "BPC-157 / TB-500 / GHK-Cu",
      50,
      "BH50offBPCMonthly",
      BPC_TB500_GHK_CU_PRICING,
      "1-month",
    ),
  ],
} as const;
export type BlackFridayOffers = BlackFridayOffer | readonly BlackFridayOffer[];

export function asOffers(
  offers: BlackFridayOffers | undefined,
): readonly BlackFridayOffer[] {
  if (!offers) return [];
  return "code" in offers ? [offers] : offers;
}

export const planMonths = (plan: BlackFridayPlan) =>
  Number.parseInt(plan.label, 10) || 1;

/**
 * The promo that FAQ answers quote next to the regular price. Set to null when
 * the campaign ends (and update the holiday line in public/llms.txt).
 */
export const FAQ_PROMO_EVENT: PromoEventId | null = "holiday";

/**
 * Rewrites the GLP-1 pricing sentences that describe the standing promo codes
 * (sema-off100, Tirz100) so an answer never shows two different deals. Text
 * without those codes passes through.
 */
export function withPromoGlpPricing(text: string, ev: PromoEvent): string {
  if (!/sema-off100|Tirz100/.test(text)) return text;
  const sema = BLACK_FRIDAY_OFFERS.semaglutide;
  const tirz = BLACK_FRIDAY_OFFERS.tirzepatide;
  const sp = sema.plans![0]!;
  const tp = tirz.plans![0]!;
  const s6 = getPlan(COMPOUNDED_SEMAGLUTIDE_PRICING, 6);
  const s12 = getPlan(COMPOUNDED_SEMAGLUTIDE_PRICING, 12);
  const semaText = `On a 3-month plan, ${ev.name} code ${sema.code} takes ${formatUsd(sema.discountUsd)} off through ${ev.endsLabel}: ${formatUsd(sp.dealUsd)} for 3 months instead of ${formatUsd(sp.regularUsd)}, an effective ${formatUsd(sp.dealUsd / 3)}/month. Longer plans are ${formatUsd(s6.monthlyUsd)}/mo on 6 months (save ${formatUsd(s6.savingsUsd)}) or ${formatUsd(s12.monthlyUsd)}/mo annually (save ${formatUsd(s12.savingsUsd)}) at regular pricing. It is a one-time code, can only be redeemed once per patient, and can't be combined with other offers.`;
  const tirzText = `${ev.name} code ${tirz.code} takes ${formatUsd(tirz.discountUsd)} off the 3-month maintenance plan through ${ev.endsLabel}: ${formatUsd(tp.dealUsd)} for 3 months instead of ${formatUsd(tp.regularUsd)}, an effective ${formatUsd(tp.dealUsd / 3)}/month. It is a one-time code, can only be redeemed once per patient, and can't be combined with other offers.`;
  return text
    .replace(
      /On a 3-month plan, one-time code sema-off100[\s\S]*?once per patient\./g,
      semaText,
    )
    .replace(/Promo code Tirz100[\s\S]*?can't be used together\./g, tirzText);
}

/** GLP-1 FAQ text with the active promo's price in place of the standing codes. */
export function faqGlpPricing(text: string): string {
  return FAQ_PROMO_EVENT
    ? withPromoGlpPricing(text, PROMO_EVENTS[FAQ_PROMO_EVENT])
    : text;
}

/**
 * Sentence that follows a regular-price FAQ answer: the active promo code and
 * what each plan costs with it, beside the regular price. Starts with a space
 * and is empty when no promo is running, so it can be appended inline.
 * `name` labels the product where one answer covers several.
 */
export function faqPromoSentence(
  offers: BlackFridayOffers,
  options: { name?: string; dose?: string } = {},
): string {
  if (!FAQ_PROMO_EVENT) return "";
  const ev = PROMO_EVENTS[FAQ_PROMO_EVENT];
  const perMonth = (usd: number, months: number) =>
    months > 1 ? `, about ${formatUsd(usd / months)}/mo` : "";
  const clauses = asOffers(offers).map((offer) => {
    const plans = (offer.plans ?? []).map((plan) => {
      const m = planMonths(plan);
      const price =
        m > 1
          ? `${formatUsd(plan.dealUsd)} for ${m} months${perMonth(plan.dealUsd, m)}`
          : formatUsd(plan.dealUsd);
      return `the ${options.dose ? `${options.dose} ` : ""}${plan.label} is ${price} (regularly ${formatUsd(plan.regularUsd)}${perMonth(plan.regularUsd, m)})`;
    });
    return `with code ${offer.code}, ${plans.join(" and ")}`;
  });
  const subject = options.name ? ` for ${options.name}` : "";
  const doseNote = options.dose
    ? ` The ${formatUsd(asOffers(offers)[0]!.discountUsd)} discount also applies to the other doses.`
    : "";
  return ` ${ev.name} price${subject} through ${ev.endsLabel}: ${clauses.join("; ")}.${doseNote} ${NO_CHARGE_SENTENCE} A code is one-time, one per patient, and can't be combined with other offers; later payments are at the regular price.`;
}

/** Every dollar figure the promo wording can produce, for the price guards. */
export function listKnownPromoUsdAmounts(): number[] {
  const amounts = new Set<number>();
  for (const offer of [
    ...Object.values(BLACK_FRIDAY_OFFERS),
    ...Object.values(BLACK_FRIDAY_PRODUCT_OFFERS).flat(),
  ] as BlackFridayOffer[]) {
    amounts.add(offer.discountUsd);
    for (const plan of offer.plans ?? []) {
      const months = planMonths(plan);
      for (const total of [plan.regularUsd, plan.dealUsd]) {
        amounts.add(roundUsd(total));
        amounts.add(roundUsd(total / months));
      }
    }
  }
  return [...amounts];
}
