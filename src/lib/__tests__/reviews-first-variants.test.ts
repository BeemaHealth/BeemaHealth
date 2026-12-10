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
  expect(Object.keys(drafts).map(pageOf).sort()).toEqual(
    Object.keys(holidays).map(pageOf).sort(),
  );
});

describe.each(Object.entries(drafts).map(([p, m]) => [pageOf(p), m.variant]))(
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
      if (page !== "home") expect(html).toContain("Copy code");
    });

    it("leaves the holiday page without the new blocks", async () => {
      const html = await render(live);
      expect(html).not.toContain('id="reviews"');
      expect(html).not.toContain(HERO_LINE);
    });
  },
);
