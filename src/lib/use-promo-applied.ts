import { useSyncExternalStore } from "react";
import {
  PROMO_PARAM,
  PROMO_SOURCE_COUPON,
  PROMO_SOURCE_PARAM,
} from "@/lib/promo";
import { getBaskHandoffParams } from "@/lib/utm";

const subscribe = () => () => {};

/**
 * True when this visit's Bask links carry `code`, so checkout applies it.
 * False in the prerendered HTML and for direct visitors, who type the code.
 */
export function usePromoApplied(code: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      const params = getBaskHandoffParams();
      return (
        params[PROMO_SOURCE_PARAM] === PROMO_SOURCE_COUPON &&
        params[PROMO_PARAM] === code
      );
    },
    () => false,
  );
}
