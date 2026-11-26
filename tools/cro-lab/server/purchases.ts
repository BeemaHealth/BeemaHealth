// One row per Bask purchase, tied back to that buyer's signup and checkout.
// Pseudonymous (see PurchaseRecord) and cached in memory only: an order tied to
// a product is sensitive, so none of it goes into the on-disk day cache.
import {
  GA4_PROPERTY_ID,
  RANGE_START,
  baskAttribution,
  baskEventFilter,
  ctaIdFromLocation,
  defaultRunner,
  dv,
  isDraftUrl,
  minuteIso,
  mv,
  srcPageFromLocation,
  type Runner,
} from "./ga4.ts";
import { pageIdFromCtaId, pageIdFromSrcPage } from "../shared/pages.ts";
import type {
  DownstreamEvent,
  PurchaseRecord,
  StageMatch,
} from "../shared/types.ts";

/**
 * Ad click ids that are unique to one click. gbraid and wbraid are left out
 * because Google shares them across clicks.
 */
const CLICK_ID_PARAMS = ["fbclid", "gclid", "ttclid", "msclkid"] as const;
/** Without a click id, an earlier step must be this recent to be matched. */
const DEVICE_MATCH_WINDOW_MS = 24 * 3600_000;
const CACHE_MS = 60_000;

type Hit = {
  event: DownstreamEvent;
  at: string;
  location: string;
  params: URLSearchParams;
  clickId: string | null;
  /** city, OS, browser and first source; null when the city is unknown. */
  device: string | null;
  firstSourceMedium: string;
  revenue: number;
};

function clickIdOf(params: URLSearchParams): string | null {
  for (const name of CLICK_ID_PARAMS) {
    const value = params.get(name);
    if (value) return `${name}=${value}`;
  }
  return null;
}

/**
 * The signup or checkout behind a purchase. The same ad click id is exact.
 * Without one, it takes the single step from the same city, OS, browser and
 * first source in the day before; two or more candidates means no match.
 */
function matchStage(
  purchase: Hit,
  hits: Hit[],
  event: DownstreamEvent,
): { at: string; match: StageMatch } | null {
  const before = hits
    .filter((h) => h.event === event && h.at <= purchase.at)
    .sort((a, b) => a.at.localeCompare(b.at));
  if (purchase.clickId) {
    const same = before.filter((h) => h.clickId === purchase.clickId);
    if (same.length) return { at: same[same.length - 1].at, match: "click-id" };
  }
  if (!purchase.device) return null;
  const earliest = Date.parse(purchase.at) - DEVICE_MATCH_WINDOW_MS;
  const near = before.filter(
    (h) =>
      h.device === purchase.device &&
      Date.parse(h.at) >= earliest &&
      // A different click id means a different ad click.
      !(h.clickId && purchase.clickId && h.clickId !== purchase.clickId),
  );
  return near.length === 1 ? { at: near[0].at, match: "device" } : null;
}

/** The order id Bask puts on the thank-you URL (a Stripe payment intent). */
function orderIdOf(params: URLSearchParams): string | null {
  const id = params.get("id") ?? params.get("payment_intent") ?? "";
  return /^pi_[A-Za-z0-9]{1,80}$/.test(id) ? id : null;
}

/** Bask double-encodes the product name in `n`. */
function productOf(params: URLSearchParams): string {
  const raw = params.get("n") ?? "";
  let name = raw;
  try {
    name = decodeURIComponent(raw);
  } catch {
    /* keep the once-decoded value */
  }
  return name.replace(/\s+/g, " ").trim().slice(0, 120);
}

/** Every real purchase since `startDate`, newest first. */
export async function fetchPurchases(
  run: Runner = defaultRunner,
  startDate = RANGE_START,
): Promise<PurchaseRecord[]> {
  const rows = await run({
    property: `properties/${GA4_PROPERTY_ID}`,
    dateRanges: [{ startDate, endDate: "today" }],
    // 7 here plus 2 filter-only fields is GA4's limit of 9.
    dimensions: [
      { name: "dateHourMinute" },
      { name: "eventName" },
      { name: "pageLocation" },
      { name: "city" },
      { name: "operatingSystem" },
      { name: "browser" },
      { name: "firstUserSourceMedium" },
    ],
    // eventCount keeps signup and checkout rows: GA4 drops a row whose metrics
    // are all zero, and those events carry no revenue.
    metrics: [{ name: "purchaseRevenue" }, { name: "eventCount" }],
    dimensionFilter: baskEventFilter(),
  });
  const hits: Hit[] = [];
  for (const r of rows) {
    const event = dv(r, 1) as DownstreamEvent;
    const at = minuteIso(dv(r, 0));
    const location = dv(r, 2);
    if (!at || isDraftUrl(location)) continue;
    let params: URLSearchParams;
    try {
      params = new URL(location).searchParams;
    } catch {
      continue;
    }
    const city = dv(r, 3);
    hits.push({
      event,
      at,
      location,
      params,
      clickId: clickIdOf(params),
      device:
        city && city !== "(not set)"
          ? [city, dv(r, 4), dv(r, 5), dv(r, 6)].join("\u0000")
          : null,
      firstSourceMedium: dv(r, 6),
      revenue: mv(r, 0),
    });
  }
  const seen = new Set<string>();
  const out: PurchaseRecord[] = [];
  for (const p of hits
    .filter((h) => h.event === "purchase")
    .sort((a, b) => a.at.localeCompare(b.at))) {
    const orderId = orderIdOf(p.params);
    // A reloaded thank-you page fires purchase again for the same order.
    if (orderId) {
      if (seen.has(orderId)) continue;
      seen.add(orderId);
    }
    const signup = matchStage(p, hits, "signup");
    const checkout = matchStage(p, hits, "begin_checkout");
    out.push({
      orderId,
      purchasedAt: p.at,
      signupAt: signup?.at ?? null,
      signupMatch: signup?.match ?? null,
      checkoutAt: checkout?.at ?? null,
      checkoutMatch: checkout?.match ?? null,
      value: p.revenue,
      product: productOf(p.params),
      pageId:
        pageIdFromSrcPage(srcPageFromLocation(p.location)) ??
        pageIdFromCtaId(ctaIdFromLocation(p.location)),
      // No first-user campaign in this report (dimension limit).
      ...baskAttribution(p.location, p.firstSourceMedium, ""),
      ad: p.params.get("utm_content") ?? "",
    });
  }
  return out.reverse();
}

let cached: { at: number; purchases: PurchaseRecord[] } | null = null;

export async function getPurchases(
  opts: { force?: boolean; run?: Runner; nowMs?: number } = {},
): Promise<PurchaseRecord[]> {
  const now = opts.nowMs ?? Date.now();
  if (!opts.force && cached && now - cached.at < CACHE_MS)
    return cached.purchases;
  const purchases = await fetchPurchases(opts.run);
  cached = { at: now, purchases };
  return purchases;
}
