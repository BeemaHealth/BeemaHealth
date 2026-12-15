/**
 * Traffic-source inference for sessions that arrive with no utm_source.
 *
 * Why: in-app browsers (Instagram, Facebook, TikTok, ...) strip the referrer,
 * so GA4 and Bask file those visits under Direct. We recover what we can from
 * click ids and the browser's user agent, tag the landing URL with matching
 * utm_source / utm_medium, and log diagnostics to GA4 so the remaining
 * "true direct" bucket is measurable.
 *
 * Rules:
 * - Never overrides a real utm_source.
 * - Never infers from a present referrer: GA4 already attributes those
 *   (organic search, referrals), and a UTM would make them look worse.
 * - Values are public traffic metadata, never PHI.
 */

export type InferredBy =
  | "utm"
  | "click_id"
  | "in_app"
  | "has_referrer"
  | "none";

export type InAppBrowser =
  | "instagram"
  | "facebook"
  | "messenger"
  | "tiktok"
  | "snapchat"
  | "pinterest"
  | "linkedin"
  | "twitter"
  | "none";

export type TrafficDiagnostics = {
  /** How the source was determined. "none" = true direct, no signal found. */
  inferred_by: InferredBy;
  /** In-app browser family from the user agent, or "none". */
  in_app_browser: InAppBrowser;
  /** Hostname of document.referrer (no path/query), or "none". */
  referrer_host: string;
};

export type InferredUtms = { utm_source: string; utm_medium: string };

export type TrafficInference = {
  utms: InferredUtms | null;
  diagnostics: TrafficDiagnostics;
};

/** Order matters: Instagram and Messenger UAs also contain Facebook tokens. */
const IN_APP_PATTERNS: ReadonlyArray<[Exclude<InAppBrowser, "none">, RegExp]> =
  [
    ["instagram", /Instagram/i],
    ["messenger", /Messenger/i],
    ["facebook", /FBAN|FBAV|FB_IAB|FBIOS/],
    ["tiktok", /musical_ly|BytedanceWebview|TikTok/i],
    ["snapchat", /Snapchat/i],
    ["pinterest", /Pinterest/i],
    ["linkedin", /LinkedInApp/i],
    ["twitter", /TwitterAndroid|Twitter for iPhone/i],
  ];

export function detectInAppBrowser(userAgent: string): InAppBrowser {
  for (const [name, pattern] of IN_APP_PATTERNS) {
    if (pattern.test(userAgent)) return name;
  }
  return "none";
}

/** utm_source value per in-app browser (messenger reports as facebook). */
const IN_APP_SOURCE: Record<Exclude<InAppBrowser, "none">, string> = {
  instagram: "instagram",
  facebook: "facebook",
  messenger: "facebook",
  tiktok: "tiktok",
  snapchat: "snapchat",
  pinterest: "pinterest",
  linkedin: "linkedin",
  twitter: "x",
};

export function referrerHost(referrer: string, ownHost?: string): string {
  if (!referrer) return "none";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (!host) return "none";
    if (ownHost && host.replace(/^www\./, "") === ownHost) return "none";
    return host.slice(0, 100);
  } catch {
    return "none";
  }
}

export type InferInput = {
  search: string;
  referrer: string;
  userAgent: string;
  /** Site hostname without "www." - same-site referrers count as no referrer. */
  ownHost?: string;
};

export function inferTrafficSource(input: InferInput): TrafficInference {
  const params = new URLSearchParams(input.search);
  const inApp = detectInAppBrowser(input.userAgent);
  const refHost = referrerHost(input.referrer, input.ownHost);
  const base = { in_app_browser: inApp, referrer_host: refHost };

  if (params.get("utm_source")) {
    return { utms: null, diagnostics: { ...base, inferred_by: "utm" } };
  }

  // A real referrer means GA4 already attributes this visit.
  if (refHost !== "none") {
    return {
      utms: null,
      diagnostics: { ...base, inferred_by: "has_referrer" },
    };
  }

  const fromInApp = inApp === "none" ? null : IN_APP_SOURCE[inApp];

  if (params.get("fbclid")) {
    return {
      utms: {
        utm_source: fromInApp ?? "facebook",
        utm_medium: "paid_social",
      },
      diagnostics: { ...base, inferred_by: "click_id" },
    };
  }
  if (params.get("gclid")) {
    return {
      utms: { utm_source: "google", utm_medium: "cpc" },
      diagnostics: { ...base, inferred_by: "click_id" },
    };
  }
  if (fromInApp) {
    return {
      utms: { utm_source: fromInApp, utm_medium: "social" },
      diagnostics: { ...base, inferred_by: "in_app" },
    };
  }
  return { utms: null, diagnostics: { ...base, inferred_by: "none" } };
}
