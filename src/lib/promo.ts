/**
 * Coupon links: ads land with `?promo-source=coupon&promo=CODE`. Both keys are
 * forwarded to Bask (see BASK_HANDOFF_PARAM_KEYS), which applies the coupon at
 * checkout. A promo code is a public marketing value, never PHI.
 */
export const PROMO_PARAM = "promo";
export const PROMO_SOURCE_PARAM = "promo-source";
export const PROMO_SOURCE_COUPON = "coupon";

const PROMO_VALUE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** Promo values come from the URL, so only plain code characters pass. */
export function isValidPromoValue(value: string): boolean {
  return PROMO_VALUE_PATTERN.test(value);
}

export const PROMO_APPLIED_LINE = "Applied automatically at checkout";
