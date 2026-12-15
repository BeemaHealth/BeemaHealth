import { BASK_INTAKE_HOST } from "@/lib/gtm";
import {
  isValidPromoValue,
  PROMO_PARAM,
  PROMO_SOURCE_PARAM,
} from "@/lib/promo";

import {
  inferTrafficSource,
  type TrafficDiagnostics,
} from "@/lib/traffic-source";

const SESSION_KEY = "beemahealth_pending_utms";
const DIAG_KEY = "beemahealth_traffic_diag";

/**
 * Query keys Bask copies into `signUpSearchParams` for ad attribution
 * and coupons.
 * Must survive the marketing-site → q.beemahealth.com hop via resolveCta().
 */
export const BASK_HANDOFF_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  PROMO_SOURCE_PARAM,
  PROMO_PARAM,
] as const;

export type BaskHandoffParamKey = (typeof BASK_HANDOFF_PARAM_KEYS)[number];

/**
 * Every marketing route is statically prerendered (vite.config.ts), so the
 * "Get Started" anchor's `href` is baked in at build time with no query
 * string to read - it ships with only `cta_id`, never the utm_ or click-id
 * params. `resolveCta()` recomputes the correct href once the app hydrates,
 * but hydration means loading and running the full JS bundle first; a click
 * before that finishes still fires the stale, param-less prerendered href
 * and Bask (and every downstream ad platform) sees the visit as Direct.
 *
 * This is a plain, dependency-free classic script (not a module) rendered
 * inline right after the CTA anchors in the document body - see
 * `RootShell` in `src/routes/__root.tsx`. The browser executes it the
 * instant it's parsed, before the framework bundle is even requested, so it
 * closes that window almost entirely: by the time a human (or even a fast
 * bot) can click, the anchor's href already carries every param the
 * landing URL had. It intentionally does not touch sessionStorage - that
 * stays `capturePageUtms()`'s job once React mounts; this only has to fix
 * the very first, pre-hydration paint of the current page's own CTAs.
 */
export const BASK_HREF_SYNC_SCRIPT = `
(function () {
  try {
    var params = new URLSearchParams(window.location.search);
    var keys = ${JSON.stringify(BASK_HANDOFF_PARAM_KEYS)};
    var found = {};
    var any = false;
    for (var i = 0; i < keys.length; i++) {
      var value = params.get(keys[i]);
      if (value) {
        found[keys[i]] = value;
        any = true;
      }
    }
    if (!any) return;
    var anchors = document.querySelectorAll('a[href^="https://${BASK_INTAKE_HOST}/"]');
    for (var j = 0; j < anchors.length; j++) {
      try {
        var url = new URL(anchors[j].href);
        for (var key in found) url.searchParams.set(key, found[key]);
        anchors[j].href = url.toString();
      } catch (e) {}
    }
  } catch (e) {}
})();
`.trim();

export type UtmParams = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  /** Meta click id - not PHI. */
  fbclid: string;
  /** Google click id - not PHI. */
  gclid: string;
  /** Coupon link params - see lib/promo.ts. Not PHI. */
  [PROMO_SOURCE_PARAM]: string;
  [PROMO_PARAM]: string;
  landing_page_slug: string;
  /** On-site CTA that led here (e.g. home_hero) - not PHI. */
  cta_id: string;
  /** document.referrer at first capture (truncated) - not PHI. */
  referrer: string;
  /** First path seen this session (e.g. /, /glp-1-houston/) - not PHI. */
  landing_path: string;
};

export type AttributionSnapshot = Partial<UtmParams> & {
  /** Current path at submit time. */
  page_path?: string;
};

/** Max length per handoff / UTM value stored in sessionStorage. */
const ATTR_VALUE_MAX = 256;

/**
 * Gmail (and some “copy link” UIs) sometimes percent-encode the entire UTM
 * query so `=` → `%3D` and `&` → `%26`. The browser then treats the blob as
 * one parameter *name*, so GA never sees `utm_source` / `utm_content`.
 *
 * Example broken:
 *   ?utm_source%3Dx%26utm_medium%3Dsocial%26…&source=gmail&ust=…
 * Repaired:
 *   ?utm_source=x&utm_medium=social&…&source=gmail&ust=…
 */
export function repairMangledUtmSearch(search: string): string {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) return search.startsWith("?") ? "?" : "";

  const params = new URLSearchParams(raw);
  if (params.get("utm_source")) {
    return search.startsWith("?") ? `?${raw}` : raw;
  }

  // Case: first segment is fully encoded (`utm_source%3Dx%26utm_medium%3D…`)
  const amp = raw.indexOf("&");
  const first = amp === -1 ? raw : raw.slice(0, amp);
  const rest = amp === -1 ? "" : raw.slice(amp); // includes leading &
  if (/%3[Dd]|%26/.test(first) && /utm_source/i.test(first)) {
    try {
      const decoded = decodeURIComponent(first);
      if (decoded.includes("utm_source=") && decoded.includes("&")) {
        const fixed = `${decoded}${rest}`;
        return search.startsWith("?") ? `?${fixed}` : fixed;
      }
    } catch {
      // ignore bad encoding
    }
  }

  // Case: URLSearchParams already decoded the blob into a key named
  // `utm_source=x&utm_medium=social&…` with an empty value
  for (const key of params.keys()) {
    if (key.startsWith("utm_source=") && key.includes("&")) {
      const merged = new URLSearchParams(key);
      if (!merged.get("utm_source")) continue;
      if (rest) {
        for (const [k, v] of new URLSearchParams(rest.slice(1))) {
          if (!merged.has(k)) merged.set(k, v);
        }
      }
      const out = merged.toString();
      return search.startsWith("?") ? `?${out}` : out;
    }
  }

  return search.startsWith("?") ? `?${raw}` : raw;
}

/**
 * If the address bar has a Gmail-mangled UTM query, rewrite it in place so
 * GA4’s automatic campaign detection can read real utm_* keys.
 */
export function repairMangledUtmLocation(): boolean {
  if (typeof window === "undefined") return false;
  const current = window.location.search;
  const fixed = repairMangledUtmSearch(current);
  if (!fixed || fixed === current) return false;
  if (!new URLSearchParams(fixed).get("utm_source")) return false;
  const next = `${window.location.pathname}${fixed}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", next);
  return true;
}

export function readUtmsFromUrl(
  search: string = typeof window !== "undefined" ? window.location.search : "",
): Partial<UtmParams> {
  const params = new URLSearchParams(repairMangledUtmSearch(search));
  const result: Partial<UtmParams> = {};
  for (const key of BASK_HANDOFF_PARAM_KEYS) {
    const val = params.get(key);
    if (!val) continue;
    const isPromo = key === PROMO_PARAM || key === PROMO_SOURCE_PARAM;
    if (isPromo && !isValidPromoValue(val)) continue;
    result[key] = val.slice(0, ATTR_VALUE_MAX);
  }
  const cta = params.get("cta_id");
  if (cta) result.cta_id = cta.slice(0, 64);
  return result;
}

/**
 * Params to append on Bask intake links: click IDs + all five utm_* keys.
 * Merges sessionStorage (survives in-site navigation) with the current URL
 * (covers the landing page before/without a prior capture).
 * Never includes PHI - only public ad/attribution query keys.
 */
export function getBaskHandoffParams(): Partial<
  Record<BaskHandoffParamKey, string>
> {
  const pending = getPendingUtms();
  const fromUrl =
    typeof window !== "undefined"
      ? readUtmsFromUrl()
      : ({} as Partial<UtmParams>);
  // URL overlays pending so a fresh land with new click ids wins; navigating
  // away (no params in URL) keeps session values from pending.
  const merged: Partial<UtmParams> = { ...pending, ...fromUrl };
  const out: Partial<Record<BaskHandoffParamKey, string>> = {};
  for (const key of BASK_HANDOFF_PARAM_KEYS) {
    const val = merged[key];
    if (val) out[key] = val;
  }
  return out;
}

export function storePendingUtms(utms: Partial<UtmParams>): void {
  if (Object.keys(utms).length === 0) return;
  try {
    const existing = getPendingUtms();
    // Don't overwrite an existing landing page slug / first-touch fields with empty
    const merged = { ...existing, ...utms };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(merged));
  } catch {
    // sessionStorage unavailable - ignore
  }
}

export function getPendingUtms(): Partial<UtmParams> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<UtmParams>;
  } catch {
    return {};
  }
}

/** First-landing traffic diagnostics for GA4 (no PHI). See traffic-source.ts. */
export function getTrafficDiagnostics(): TrafficDiagnostics | null {
  try {
    const raw = sessionStorage.getItem(DIAG_KEY);
    return raw ? (JSON.parse(raw) as TrafficDiagnostics) : null;
  } catch {
    return null;
  }
}

/**
 * Diagnostics for GA4, only when the script actually inferred a source
 * (click id or in-app browser). Real UTMs, organic search, referrals and true
 * direct visits return null, so GA4 events for them are left exactly as they
 * were before inference existed.
 */
export function getInferredTrafficDiagnostics(): TrafficDiagnostics | null {
  const diag = getTrafficDiagnostics();
  if (!diag) return null;
  return diag.inferred_by === "click_id" || diag.inferred_by === "in_app"
    ? diag
    : null;
}

/**
 * On the first landing of a session with no utm_source, infer source/medium
 * from click ids or the in-app browser and write them into the address bar
 * (replaceState, no reload) so GA4, the Meta pixel and the Bask handoff all
 * read the same values. Always records diagnostics for GA4.
 */
function applyTrafficInference(): void {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  // Diagnostics are written before the URL rewrite below. The router wraps
  // history.replaceState and can re-enter capturePageUtms() synchronously,
  // before landing_path is stored; this guard stops that nested call from
  // re-inferring (and overwriting the diagnostics) off the rewritten URL.
  if (getTrafficDiagnostics()) return;
  const { utms, diagnostics } = inferTrafficSource({
    search: window.location.search,
    referrer: typeof document !== "undefined" ? document.referrer : "",
    userAgent: navigator.userAgent ?? "",
    ownHost: window.location.hostname?.replace(/^www\./, ""),
  });
  try {
    sessionStorage.setItem(DIAG_KEY, JSON.stringify(diagnostics));
  } catch {
    // sessionStorage unavailable - ignore
  }
  if (!utms || typeof window.history?.replaceState !== "function") return;
  const params = new URLSearchParams(window.location.search);
  params.set("utm_source", utms.utm_source);
  params.set("utm_medium", utms.utm_medium);
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}?${params.toString()}${window.location.hash}`,
  );
}

/** Test helper. Not called by the app: diagnostics last the whole session. */
export function clearTrafficDiagnostics(): void {
  try {
    sessionStorage.removeItem(DIAG_KEY);
  } catch {
    // ignore
  }
}

/**
 * Clears pending UTMs only. Traffic diagnostics are deliberately kept: the
 * homepage clears pending UTMs after creating its funnel session and then
 * re-runs capturePageUtms(); losing the diagnostics there would re-infer from
 * the already-rewritten URL and report "utm" instead of the real source.
 */
export function clearPendingUtms(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

/**
 * Capture UTMs + cta_id from the URL, and first-touch referrer / landing path.
 * Safe for sessionStorage (no PHI). Works without a backend - Formspree / GA
 * read these later.
 */
export function capturePageUtms(): void {
  if (typeof window === "undefined") return;

  // Fix Gmail/double-encoded UTMs before Formspree + GA read the query.
  repairMangledUtmLocation();

  // First landing of the session only: SPA navigations land here with the
  // query already gone, and must not be re-labelled.
  if (!getPendingUtms().landing_path) applyTrafficInference();

  const fromUrl = readUtmsFromUrl();
  const existing = getPendingUtms();
  const patch: Partial<UtmParams> = { ...fromUrl };

  if (!existing.referrer && document.referrer) {
    patch.referrer = document.referrer.slice(0, 512);
  }
  if (!existing.landing_path) {
    patch.landing_path =
      `${window.location.pathname}${window.location.search}`.slice(0, 256);
  }

  if (Object.keys(patch).length > 0) storePendingUtms(patch);
}

/** Query key naming the marketing page a Bask-bound click happened on. */
export const BASK_SRC_PAGE_PARAM = "src_page";

/** Longest page path stamped onto a Bask URL. */
const SRC_PAGE_MAX = 128;

/**
 * Sets `src_page` (the current marketing path, e.g. /sexual-health/) on a
 * Bask intake URL. `cta_id` alone names the button, not the page: the sitewide
 * Get Started modal sends product ids (sildenafil_hero) from any page, so
 * signups and purchases need the page the click came from. Returns the URL
 * unchanged if it is not a Bask intake URL or the path is not a plain path.
 * The path is public site structure, never PHI.
 */
export function withBaskSrcPage(href: string, pathname: string): string {
  if (!pathname.startsWith("/") || pathname.length > SRC_PAGE_MAX) return href;
  try {
    const url = new URL(href);
    if (url.hostname !== BASK_INTAKE_HOST) return href;
    url.searchParams.set(BASK_SRC_PAGE_PARAM, pathname);
    return url.toString();
  } catch {
    return href;
  }
}

/**
 * Events that can lead to a Bask link being followed or copied. `click` and
 * `auxclick` cover normal and middle clicks; the rest stamp the href earlier,
 * so a link opened from the context menu, copied, keyboard-activated, or read
 * from the status bar already carries `src_page`.
 */
const STAMP_EVENTS = [
  "pointerover",
  "focusin",
  "touchstart",
  "contextmenu",
  "click",
  "auxclick",
] as const;

/**
 * Stamps `src_page` on any Bask intake link, so one listener covers every CTA
 * (prerendered hrefs cannot know the page, and the modal links are built from
 * product ids and only exist once a dialog opens). Returns a cleanup function.
 */
export function installBaskSrcPageStamp(): () => void {
  if (typeof document === "undefined") return () => {};
  const stamp = (event: Event) => {
    const anchor = (event.target as Element | null)?.closest?.("a[href]");
    if (!(anchor instanceof HTMLAnchorElement)) return;
    const next = withBaskSrcPage(anchor.href, window.location.pathname);
    if (next !== anchor.href) anchor.href = next;
  };
  // Capture phase: runs before the link navigates.
  for (const type of STAMP_EVENTS)
    document.addEventListener(type, stamp, { capture: true, passive: true });
  return () => {
    for (const type of STAMP_EVENTS)
      document.removeEventListener(type, stamp, { capture: true });
  };
}
