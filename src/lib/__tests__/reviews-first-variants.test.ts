import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { HERO_LINE } from "@/landing-variants/template/PatientReviews";
import type { LandingVariant } from "@/landing-variants/types";
import {
  BOXED_WARNING,
  OFF_LABEL_SHORT,
} from "@/landing-variants/trazodone/shared";
import { PATIENT_REVIEWS } from "@/lib/patient-reviews";

type Modules = Record<string, { variant: LandingVariant }>;
const drafts: Modules = import.meta.glob(
  "../../landing-variants/*/v*-reviews-first.tsx",
  { eager: true },
);
const holidays: Modules = import.meta.glob(
  "../../landing-variants/*/v*-holiday.tsx",
  { eager: true },
);
const pageOf = (p: string) => p.split("/").at(-2)!;
/** Reviews-first pages with no promo, covered by their own test below. */
const NO_PROMO_PAGES = ["trazodone"];
const promoDrafts = Object.entries(drafts).filter(
  ([p]) => !NO_PROMO_PAGES.includes(pageOf(p)),
);

async function render(variant: LandingVariant): Promise<string> {
  const Page = variant.Component;
  const root = createRootRoute({ component: () => createElement(Page) });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToString(createElement(RouterProvider, { router }));
}

it("has a reviews-first variant for every holiday page", () => {
  expect(promoDrafts.map(([p]) => pageOf(p)).sort()).toEqual(
    Object.keys(holidays).map(pageOf).sort(),
  );
});

describe.each(promoDrafts.map(([p, m]) => [pageOf(p), m.variant]))(
  "%s reviews-first variant",
  (page, draft) => {
    const live = Object.entries(holidays).find(([p]) => pageOf(p) === page)![1]
      .variant;

    it("shows reviews before pricing and the story", async () => {
      const html = await render(draft);
      const reviews = html.indexOf('id="reviews"');
      expect(reviews).toBeGreaterThan(-1);
      for (const r of PATIENT_REVIEWS) expect(html).toContain(r.name);
      // The homepage keeps its own hero copy.
      if (page !== "home") expect(html).toContain(HERO_LINE);
      for (const id of [
        "pricing",
        "cash-pricing",
        "formulations",
        "treatments",
        "our-story",
        "patient-story",
      ]) {
        const at = html.indexOf(`id="${id}"`);
        if (at > -1) expect(at, id).toBeGreaterThan(reviews);
      }
      expect(html).not.toMatch(/no video/i);
      // Pages with a hero price show the short small print.
      if (!["ed", "hair-loss", "home", "sexual-health"].includes(page)) {
        expect(html).toContain("See details");
        expect(html).toContain("Offer ends");
        // The long compounded sentence sits in the hidden details only.
        const visible = html.slice(
          html.indexOf("Offer ends"),
          html.indexOf("See details"),
        );
        expect(visible).not.toContain("clinically appropriate");
      }
      // Shortening the hero never drops a compounded disclosure.
      if ((await render(live)).includes("not FDA-approved"))
        expect(html).toContain("not FDA-approved");
    });

    it("drops the big deal card and keeps a copyable code", async () => {
      const html = await render(draft);
      // "Your <event> code" is the heading of the big card.
      expect(html).not.toMatch(/>Your (<!-- -->)?Holiday/);
      // The hair-loss hub shows no copyable codes (removed 2026-12-10).
      if (page === "hair-loss") expect(html).not.toContain("Copy code");
      else if (page !== "home") expect(html).toContain("Copy code");
    });

    it("leaves the holiday page without the new blocks", async () => {
      const html = await render(live);
      expect(html).not.toContain('id="reviews"');
      expect(html).not.toContain(HERO_LINE);
    });
  },
);

it("hair-loss Get Started buttons scroll to the formulations, not an intake", async () => {
  const [, hairLoss] = Object.entries(drafts).find(
    ([p]) => pageOf(p) === "hair-loss",
  )!;
  const html = await render(hairLoss.variant);
  expect(html.match(/href="#hair-formulations"/g)).toHaveLength(2);
  expect(html).toContain('id="hair-formulations"');
  expect(html).not.toMatch(/cta_id=hair_(hero|footer)/);
});

it("trazodone reviews-first keeps off-label visible and claims no offer", async () => {
  const [, trazodone] = Object.entries(drafts).find(
    ([p]) => pageOf(p) === "trazodone",
  )!;
  const html = await render(trazodone.variant);
  expect(html).toContain('id="reviews"');
  expect(html).toContain(HERO_LINE);
  expect(html).not.toContain("Offer ends");
  expect(html).not.toContain("Copy code");
  // React separates adjacent text nodes with empty comments.
  const text = html.replaceAll("<!-- -->", "");
  expect(
    text.slice(
      text.indexOf(`${NO_CHARGE_SENTENCE} Prescribing`),
      text.indexOf("See details"),
    ),
  ).toContain(OFF_LABEL_SHORT);
  expect(html).toContain(BOXED_WARNING.slice(0, 60));
});
