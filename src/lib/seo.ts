import { SITE_URL } from "@/lib/site-urls";
import { SUPPORT_EMAIL, SUPPORT_PHONE_E164 } from "@/lib/contact-info";
import { GOOGLE_BUSINESS_LISTING_URL } from "@/lib/google-business";
import { LEGITSCRIPT_VERIFY_URL } from "@/lib/legitscript";
import { SOCIAL_PROFILE_URLS } from "@/lib/social-profiles";
import {
  CLINICAL_PROVIDER_LEGAL_NAME,
  SEAN_ARORA_PROVIDER,
} from "@/lib/provider-info";

/**
 * Canonical production origin - single source of truth for absolute URLs in
 * canonicals, OG tags, and the sitemap.
 *
 * On any domain change, update together in one release:
 * - SITE_URL (src/lib/site-urls.ts, re-exported here)
 * - public/CNAME
 * - public/robots.txt (Sitemap: line)
 * - public/sitemap.xml (all URLs)
 * - public/llms.txt (all URLs)
 * See docs/marketing/SEO-AEO-GEO-PLAN.md (G9 cutover checklist).
 */
export { SITE_URL, STAGING_URL } from "./site-urls";

/**
 * Homepage <title> and social title. Leads with the two highest-intent
 * services (GLP-1 weight loss, ED) so the SERP snippet says what we sell.
 * Keep under ~60 characters so Google does not truncate it.
 */
export const HOME_TITLE =
  "GLP-1 Weight Loss & ED Treatment Online | Beema Health";

/** Absolute URL for a site asset or file, e.g. absoluteUrl("/beema-mark.png"). */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}

/**
 * Canonical URL for an indexable page, e.g. canonicalUrl("/weight-loss").
 *
 * GitHub Pages serves prerendered pages as directory indexes and 301s the
 * bare path to the trailing-slash form (/weight-loss → /weight-loss/), so
 * canonicals and public/sitemap.xml must use the trailing-slash URL - it is
 * the one that returns 200. Use absoluteUrl() for assets, never this.
 */
export function canonicalUrl(path: string): string {
  return `${SITE_URL}${path.endsWith("/") ? path : `${path}/`}`;
}

/**
 * Site-wide entity schema, rendered as JSON-LD in the root layout head.
 *
 * GEO note: search and AI retrieval pipelines use this to resolve the
 * "Beema Health" entity. The description must stay factually consistent
 * with public/llms.txt and page copy - LLMs favor sources whose facts
 * never contradict each other.
 */
export const ORGANIZATION_JSONLD = {
  "@context": "https://schema.org",
  "@type": "MedicalOrganization",
  "@id": `${SITE_URL}/#organization`,
  name: "Beema Health",
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/beemahealth-logo.png`,
  description:
    "Beema Health is a US online medical company. Licensed providers evaluate patients online and, when clinically appropriate, prescribe GLP-1 weight-loss medications, hair loss, ED, NAD+, and sermorelin treatments, with transparent cash pricing, US pharmacy fulfillment, and ongoing follow-up care.",
  areaServed: { "@type": "Country", name: "United States" },
  sameAs: [
    GOOGLE_BUSINESS_LISTING_URL,
    LEGITSCRIPT_VERIFY_URL,
    ...SOCIAL_PROFILE_URLS,
  ],
  contactPoint: {
    "@type": "ContactPoint",
    email: SUPPORT_EMAIL,
    telephone: SUPPORT_PHONE_E164,
    url: `${SITE_URL}/contact/`,
    contactType: "Customer Support",
  },
} as const;

export const WEBSITE_JSONLD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: "Beema Health",
  publisher: { "@id": `${SITE_URL}/#organization` },
} as const;

export type FaqJsonLdItem = { q: string; a: string };

/** FAQPage JSON-LD - pass exactly the Q&A items rendered visibly on the page. */
export function faqPageJsonLd(items: readonly FaqJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export type BreadcrumbJsonLdItem = { name: string; path: string };

/** BreadcrumbList JSON-LD - pass items matching the visible breadcrumb trail exactly. */
export function breadcrumbJsonLd(items: readonly BreadcrumbJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

/**
 * Named clinical reviewer, for schema.org `reviewedBy` on medical content.
 *
 * Sourced from src/lib/provider-info.ts (the same NPI-verified data already
 * disclosed in the FAQ) - never invent a reviewer name/credential that isn't
 * backed by that file. Framing intentionally matches its FAQ answers:
 * clinicians decide independently, so this names clinical leadership/oversight
 * rather than claiming Dr. Arora personally reviews every page or patient.
 */
export const CLINICAL_REVIEWER_JSONLD = {
  "@type": "Physician",
  name: SEAN_ARORA_PROVIDER.displayName,
  honorificSuffix: SEAN_ARORA_PROVIDER.credentials,
  identifier: {
    "@type": "PropertyValue",
    propertyID: "NPI",
    value: SEAN_ARORA_PROVIDER.npi,
  },
  jobTitle: SEAN_ARORA_PROVIDER.role,
  /**
   * schema.org MedicalSpecialty is a closed enumeration - "Family Medicine"
   * is not a member of it and validates as an unrecognized value. PrimaryCare
   * is the enum member that covers family/primary care practice.
   * See https://schema.org/MedicalSpecialty before changing this.
   */
  medicalSpecialty: "PrimaryCare",
  worksFor: {
    "@type": "MedicalOrganization",
    name: CLINICAL_PROVIDER_LEGAL_NAME,
  },
} as const;

export type MedicalWebPageJsonLdInput = {
  name: string;
  description: string;
  path: string;
  /** Set true to attach CLINICAL_REVIEWER_JSONLD as reviewedBy - use on pages presenting clinical/medical guidance (e.g. /safety). */
  reviewedByClinicalLead?: boolean;
  /** ISO date (YYYY-MM-DD) of the last content-significant edit to this page - keep honest, matches any visible "reviewed on"/"updated" text on the page. */
  dateModified?: string;
};

/**
 * MedicalWebPage JSON-LD for informational pages that have no visible FAQ
 * accordion (so faqPageJsonLd() doesn't apply - see its docstring). Use for
 * pages that explain medical/process content rather than offer a service.
 */
export function medicalWebPageJsonLd({
  name,
  description,
  path,
  reviewedByClinicalLead,
  dateModified,
}: MedicalWebPageJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name,
    description,
    url: canonicalUrl(path),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    ...(reviewedByClinicalLead ? { reviewedBy: CLINICAL_REVIEWER_JSONLD } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

export type ServiceOfferInput = {
  /** Introductory/first-month price, in whole USD (e.g. 99 for $99). */
  introPrice: number;
  /** Ongoing recurring monthly price, in whole USD (e.g. 199 for $199/mo). */
  recurringPrice: number;
};

export type ServiceJsonLdInput = {
  name: string;
  description: string;
  path: string;
  serviceType: string;
  /** Set true to attach CLINICAL_REVIEWER_JSONLD as reviewedBy. */
  reviewedByClinicalLead?: boolean;
  /**
   * Pricing for the clinical service itself - deliberately modeled as a
   * Service + Offer, never as schema.org Product/Drug. This is a prescription
   * -gated telehealth service (intake does not guarantee a prescription), and
   * Google's Merchant/Product structured-data policies prohibit shoppable
   * Product markup for prescription medications. An Offer nested under
   * Service describes "access to evaluation + fulfillment if prescribed"
   * without implying a purchasable drug listing.
   */
  offer?: ServiceOfferInput;
  /** ISO date (YYYY-MM-DD) of the last content-significant edit to this page - keep honest, matches any visible "reviewed on"/"updated" text on the page. */
  dateModified?: string;
  /**
   * Defaults to the United States. City landers may pass Houston + US (or
   * similar) so Service markup matches the page's market without implying
   * the whole site is single-city.
   */
  areaServed?: unknown;
};

const DEFAULT_AREA_SERVED = {
  "@type": "Country",
  name: "United States",
} as const;

/** Service JSON-LD for a page describing a service Beema Health offers (as opposed to an informational page - see medicalWebPageJsonLd()). */
export function serviceJsonLd({
  name,
  description,
  path,
  serviceType,
  reviewedByClinicalLead,
  offer,
  dateModified,
  areaServed,
}: ServiceJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    serviceType,
    url: canonicalUrl(path),
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: areaServed ?? DEFAULT_AREA_SERVED,
    ...(reviewedByClinicalLead ? { reviewedBy: CLINICAL_REVIEWER_JSONLD } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(offer
      ? {
          offers: {
            "@type": "Offer",
            url: canonicalUrl(path),
            priceCurrency: "USD",
            price: offer.recurringPrice,
            priceSpecification: [
              {
                "@type": "UnitPriceSpecification",
                price: offer.introPrice,
                priceCurrency: "USD",
                billingIncrement: 1,
                unitText: "MONTH",
                description: "First month (promotional price)",
              },
              {
                "@type": "UnitPriceSpecification",
                price: offer.recurringPrice,
                priceCurrency: "USD",
                billingIncrement: 1,
                unitText: "MONTH",
                description: "Recurring monthly price after the first month",
              },
            ],
            availability: "https://schema.org/InStock",
            eligibleRegion: { "@type": "Country", name: "United States" },
            seller: { "@id": `${SITE_URL}/#organization` },
          },
        }
      : {}),
  };
}
