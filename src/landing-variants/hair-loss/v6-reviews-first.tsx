import type { LandingVariant } from "../types";
import { withPromoEvent } from "../template/BlackFriday";
import { withReviewsFirst } from "../template/reviews-first";
import { variant as blackFriday } from "./v2-black-friday";

/**
 * Reviews-first test of the live holiday page: same offers, CTA ids and FAQ.
 * Layout changes live in the shared pages, behind `withReviewsFirst`.
 */
export const variant: LandingVariant = {
  id: "v6-reviews-first",
  label: "Reviews first (holiday)",
  Component: withReviewsFirst(withPromoEvent(blackFriday, "holiday")),
};
