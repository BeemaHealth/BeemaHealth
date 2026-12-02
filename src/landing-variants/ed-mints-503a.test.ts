import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type ComponentType } from "react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";

const modules = import.meta.glob(
  ["./ed-mints/v*.tsx", "./ed-mints-boston/v*.tsx"],
  { eager: true },
) as Record<string, { variant: { id: string; Component: ComponentType } }>;

describe("every ED Mints variant names the 503A pharmacy and never 503B", () => {
  const entries = Object.entries(modules);
  it("finds the variants", () => expect(entries.length).toBe(13));

  for (const [path, mod] of entries) {
    it(path, async () => {
      const root = createRootRoute({ component: mod.variant.Component });
      const router = createRouter({
        routeTree: root,
        history: createMemoryHistory({ initialEntries: ["/"] }),
      });
      await router.load();
      const html = renderToStaticMarkup(
        createElement(RouterProvider, { router }),
      );
      expect(html).toMatch(/503A/);
      expect(html).not.toMatch(/503\s?-?B/i);
    });
  }
});
