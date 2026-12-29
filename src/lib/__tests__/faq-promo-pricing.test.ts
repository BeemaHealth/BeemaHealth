import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { describe, expect, it } from "vitest";
import { FAQ_ITEMS as tadalafilFaq } from "@/landing-variants/tadalafil/shared";
import { FAQ_ITEMS as finasterideFaq } from "@/landing-variants/oral-finasteride/shared";
import { FAQ_ITEMS as tirzepatideFaq } from "@/landing-variants/tirzepatide/shared";
import { formatUsd } from "@/lib/medication-pricing";
import {
  BLACK_FRIDAY_OFFERS,
  BLACK_FRIDAY_PRODUCT_OFFERS,
  type BlackFridayOffer,
} from "@/lib/promo-offers";
import { FAQ_GROUPS } from "@/lib/veya-data";

const answers = (items: readonly { a: string }[]) =>
  items.map((i) => i.a).join(" ");

function expectBothPrices(text: string, offer: BlackFridayOffer) {
  const plan = offer.plans![0]!;
  expect(text).toContain(offer.code);
  expect(text).toContain(formatUsd(plan.dealUsd));
  expect(text).toContain(formatUsd(plan.regularUsd));
}

describe("FAQ answers quote the regular and the holiday price", () => {
  it("on single-product pages", () => {
    expectBothPrices(answers(tadalafilFaq), BLACK_FRIDAY_OFFERS.tadalafil);
    expectBothPrices(
      answers(finasterideFaq),
      BLACK_FRIDAY_PRODUCT_OFFERS.finasteride,
    );
  });

  it("shows the tadalafil monthly figure next to the regular one", () => {
    expect(answers(tadalafilFaq)).toContain("$39.67/mo");
    expect(answers(tadalafilFaq)).toContain("$49.67/mo");
    expect(answers(tadalafilFaq)).toContain(
      "$119 for 3 months, about $39.67/mo",
    );
    expect(answers(tadalafilFaq)).toContain(NO_CHARGE_SENTENCE);
  });

  it("never shows a standing GLP-1 code beside the holiday code", () => {
    for (const text of [
      answers(tirzepatideFaq),
      answers(FAQ_GROUPS.flatMap((g) => g.items)),
    ]) {
      expectBothPrices(text, BLACK_FRIDAY_OFFERS.tirzepatide);
      expect(text).not.toMatch(/sema-off100|Tirz100/);
    }
  });
});
