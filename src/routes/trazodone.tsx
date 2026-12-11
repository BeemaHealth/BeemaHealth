import { bootImagePreloadLinks } from "@/lib/boot-assets";
import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  canonicalUrl,
  breadcrumbJsonLd,
  faqPageJsonLd,
  serviceJsonLd,
} from "@/lib/seo";
import { trackPageViewed } from "@/lib/analytics";
import { TRAZODONE_PRICING } from "@/lib/simple-treatment-pricing";
import { LandingExperiment } from "@/landing-variants/runtime";
import {
  TITLE,
  DESCRIPTION,
  SERVICE_DESCRIPTION,
  FAQ_ITEMS,
} from "@/landing-variants/trazodone/shared";

export const Route = createFileRoute("/trazodone")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonicalUrl("/trazodone") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/trazodone") },
      ...bootImagePreloadLinks("/trazodone"),
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Trazodone", path: "/trazodone" },
          ]),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(faqPageJsonLd(FAQ_ITEMS)),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceJsonLd({
            name: "Trazodone Sleep Telehealth Care",
            description: SERVICE_DESCRIPTION,
            path: "/trazodone",
            serviceType: "Sleep care telehealth service",
            reviewedByClinicalLead: false,
            dateModified: "2026-12-10",
            offer: {
              introPrice: TRAZODONE_PRICING.monthlyUsd,
              recurringPrice: TRAZODONE_PRICING.monthlyUsd,
            },
          }),
        ),
      },
    ],
  }),
  component: TrazodonePage,
});

function TrazodonePage() {
  useEffect(() => {
    trackPageViewed("trazodone");
  }, []);

  return <LandingExperiment page="trazodone" />;
}
