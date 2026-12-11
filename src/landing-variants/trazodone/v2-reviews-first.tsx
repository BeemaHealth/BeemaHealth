import type { LandingVariant } from "../types";
import { withReviewsFirst } from "../template/reviews-first";
import { variant as control } from "./v1-control";

/**
 * Same layout as the other live product pages (review strip, short hero),
 * without a promo: trazodone has no discount code.
 */
export const variant: LandingVariant = {
  id: "v2-reviews-first",
  label: "Reviews first (no promo)",
  Component: withReviewsFirst(control.Component),
};
