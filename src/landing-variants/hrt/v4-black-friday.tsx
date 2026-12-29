import type { LandingVariant } from "../types";
import { HrtProductPage } from "./HrtProductPage";
import { HRT_BLACK_FRIDAY_OFFER } from "./shared";

/**
 * Black Friday variant: the shared product layout with the HRT code-only
 * offer. Cyber Monday, Christmas, and Holiday wrap this file (see their
 * files), so edit here to change the layout or offer.
 */
export const variant: LandingVariant = {
  id: "v4-black-friday",
  label: "Black Friday 2026",
  Component: () => <HrtProductPage blackFriday={HRT_BLACK_FRIDAY_OFFER} />,
};
