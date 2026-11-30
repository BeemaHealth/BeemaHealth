import { describe, expect, it } from "vitest";
import {
  BLACK_FRIDAY_ENDS_LABEL,
  BLACK_FRIDAY_OFFERS,
  BLACK_FRIDAY_PRODUCT_OFFERS,
} from "@/landing-variants/template/BlackFriday";
import nad from "../../campaigns/black-friday-nad.json";
import sildenafil from "../../campaigns/black-friday-sildenafil.json";
import tadalafil from "../../campaigns/black-friday-tadalafil.json";
import weightLoss from "../../campaigns/black-friday-weight-loss.json";

/** Mailer campaign JSON cannot import TS, so this keeps it matched to the site. */
const text = (campaign: typeof nad) => campaign.steps[0]!.body.join("\n");

describe("Black Friday email campaigns", () => {
  it.each([
    [sildenafil, BLACK_FRIDAY_OFFERS.sildenafil],
    [tadalafil, BLACK_FRIDAY_OFFERS.tadalafil],
    [nad, BLACK_FRIDAY_PRODUCT_OFFERS.nad],
  ])("$id matches the site discount, code, and end date", (campaign, offer) => {
    expect(text(campaign)).toContain(`$${offer.discountUsd} off`);
    expect(text(campaign)).toContain(offer.code);
    expect(text(campaign)).toContain(BLACK_FRIDAY_ENDS_LABEL);
  });

  it("weight-loss prices and codes match the site", () => {
    for (const offer of [
      BLACK_FRIDAY_OFFERS.semaglutide,
      BLACK_FRIDAY_OFFERS.tirzepatide,
    ]) {
      const deal = offer.plans![0]!.dealUsd;
      expect(text(weightLoss)).toContain(`$${deal} total`);
      expect(text(weightLoss)).toContain(`($${deal / 3}/month)`);
      expect(text(weightLoss)).toContain(offer.code);
    }
    expect(text(weightLoss)).toContain(BLACK_FRIDAY_ENDS_LABEL);
  });
});
