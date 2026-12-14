// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  isValidPromoValue,
  PROMO_PARAM,
  PROMO_SOURCE_COUPON,
  PROMO_SOURCE_PARAM,
} from "@/lib/promo";
import { usePromoApplied } from "@/lib/use-promo-applied";
import { readUtmsFromUrl } from "@/lib/utm";

const CODE = "BeemaHealth30offSildenafil";
const query = (code: string) =>
  `?${PROMO_SOURCE_PARAM}=${PROMO_SOURCE_COUPON}&${PROMO_PARAM}=${encodeURIComponent(code)}`;

function applied(code: string): boolean {
  let result = false;
  function Probe() {
    result = usePromoApplied(code);
    return null;
  }
  const root = createRoot(document.createElement("div"));
  act(() => root.render(createElement(Probe)));
  act(() => root.unmount());
  return result;
}

describe("coupon link handoff", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/");
    sessionStorage.clear();
  });

  it("forwards both coupon params to Bask", () => {
    expect(readUtmsFromUrl(query(CODE))).toEqual({
      [PROMO_SOURCE_PARAM]: PROMO_SOURCE_COUPON,
      [PROMO_PARAM]: CODE,
    });
  });

  it.each([
    "' OR 1=1 --",
    "<script>alert(1)</script>",
    "../../etc/passwd",
    "a; rm -rf /",
    "a".repeat(65),
  ])("rejects %s", (value) => {
    expect(isValidPromoValue(value)).toBe(false);
    expect(readUtmsFromUrl(query(value))[PROMO_PARAM]).toBeUndefined();
  });

  it("reports applied only when the link carries that card's code", () => {
    window.history.replaceState({}, "", `/sildenafil${query(CODE)}`);
    expect(applied(CODE)).toBe(true);
    expect(applied("Tirz100")).toBe(false);
  });

  it("is false for direct visitors", () => {
    expect(applied(CODE)).toBe(false);
  });
});
