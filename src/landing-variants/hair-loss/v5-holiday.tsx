import type { LandingVariant } from "../types";
import { withPromoEvent } from "../template/BlackFriday";
import { variant as blackFriday } from "./v2-black-friday";

/**
 * Holiday variant: the same layout, offers, codes and end date, with only the
 * event name swapped. Edit the base variant, not this file, to change layout
 * or pricing.
 */
export const variant: LandingVariant = {
  id: "v5-holiday",
  label: "Holiday Deal 2026",
  Component: withPromoEvent(blackFriday, "holiday"),
};
