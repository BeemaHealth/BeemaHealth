import { withPromoEvent } from "../template/BlackFriday";
import type { LandingVariant } from "../types";
import { variant as blackFriday } from "./v4-black-friday";

/**
 * Holiday variant: the Black Friday variant with the holiday event name and
 * end date swapped. Edit the Black Friday variant, not this file, to change
 * layout or the offer.
 */
export const variant: LandingVariant = {
  id: "v7-holiday",
  label: "Holiday 2026",
  Component: withPromoEvent(blackFriday, "holiday"),
};
