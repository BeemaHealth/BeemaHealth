import { ChargedOnlyIfPrescribed } from "@/components/site/ChargedOnlyIfPrescribed";
import { createContext, useContext, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReviewsFirst } from "./reviews-first";
import { PROMO_APPLIED_LINE } from "@/lib/promo";
import { usePromoApplied } from "@/lib/use-promo-applied";
import {
  ED_SILDENAFIL_DOSE_PLANS,
  ED_TADALAFIL_DOSE_PLANS,
} from "@/lib/simple-treatment-pricing";
import { formatUsd } from "@/lib/medication-pricing";
import {
  asOffers,
  BLACK_FRIDAY_ENDS_LABEL,
  BLACK_FRIDAY_OFFERS,
  BLACK_FRIDAY_PRODUCT_OFFERS,
  planMonths,
  PROMO_EVENTS,
  roundUsd,
  withPromoGlpPricing,
  type BlackFridayOffer,
  type BlackFridayOffers,
  type BlackFridayPlan,
  type PromoEvent,
  type PromoEventId,
} from "@/lib/promo-offers";
import { cn } from "@/lib/utils";
import type { LandingVariant } from "../types";

export {
  asOffers,
  BLACK_FRIDAY_ENDS_LABEL,
  BLACK_FRIDAY_OFFERS,
  BLACK_FRIDAY_PRODUCT_OFFERS,
  PROMO_EVENTS,
};
export type {
  BlackFridayOffer,
  BlackFridayOffers,
  BlackFridayPlan,
  PromoEvent,
  PromoEventId,
};

/**
 * Black Friday 2026 offer blocks for the Houston and Boston ad landers. Codes,
 * amounts and events live in `@/lib/promo-offers`.
 *
 * Coupon rules (recommended to Bask): one redemption per patient, no stacking,
 * eligible products/plans only. GLP-1 codes apply to the 3-month plan.
 */

const PromoEventContext = createContext<PromoEvent>(
  PROMO_EVENTS["black-friday"],
);

export function PromoEventProvider({
  event,
  children,
}: {
  event: PromoEventId;
  children: React.ReactNode;
}) {
  return (
    <PromoEventContext.Provider value={PROMO_EVENTS[event]}>
      {children}
    </PromoEventContext.Provider>
  );
}

/** The active promotional event (Black Friday unless a wrapper says otherwise). */
export function usePromoEvent(): PromoEvent {
  return useContext(PromoEventContext);
}

/**
 * Returns a Component that renders `base` inside the given event. Lets
 * Cyber Monday and Christmas variants reuse a Black Friday variant as is.
 */
export function withPromoEvent(
  base: LandingVariant,
  event: PromoEventId,
): LandingVariant["Component"] {
  const Base = base.Component;
  return function PromoEventVariant() {
    return (
      <PromoEventProvider event={event}>
        <Base />
      </PromoEventProvider>
    );
  };
}

/**
 * Per-pill price on the lowest-dose 3-month plan, before and after the
 * sildenafil/tadalafil code. A per-pill deal under $1 reads "Less than $1 a
 * day", which stays true because the 16/48-pill plans are taken about every
 * other day, not daily (see edEveryOtherDayNote()); same bar as
 * simplePerDaySentence.
 */
export function edBfPerPill(product: "sildenafil" | "tadalafil"): {
  regular: string;
  deal: string;
  dealUnderDollar: boolean;
} {
  const q = (
    product === "tadalafil" ? ED_TADALAFIL_DOSE_PLANS : ED_SILDENAFIL_DOSE_PLANS
  )[0]!.quarterly;
  const regular = roundUsd(q.usd / q.tablets);
  const deal = roundUsd(
    (q.usd - BLACK_FRIDAY_OFFERS[product].discountUsd) / q.tablets,
  );
  const under = deal < 1;
  return {
    regular: `${formatUsd(regular)}/pill`,
    deal: under ? "Less than $1 a day" : `${formatUsd(deal)}/pill`,
    dealUnderDollar: under,
  };
}

const BASE_TERMS =
  "This is a one-time code: it applies to this purchase only, and later payments return to the regular price. One redemption per patient. Can't be combined with other offers.";

export const BLACK_FRIDAY_TERMS = `${BASE_TERMS} Enter the code at checkout.`;

function promoTerms(applied: boolean): string {
  return applied ? `${BASE_TERMS} ${PROMO_APPLIED_LINE}.` : BLACK_FRIDAY_TERMS;
}

/** "Use code X at checkout", or the applied wording for coupon-link visitors. */
export function CheckoutCodeLine({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  const applied = usePromoApplied(code);
  return (
    <p className={className}>
      {applied
        ? `Code ${code}: ${PROMO_APPLIED_LINE.toLowerCase()}`
        : `Use code ${code} at checkout`}
    </p>
  );
}

function CopyCodeButton({ code, dark }: { code: string; dark?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code is still visible and selectable.
    }
  }
  return (
    <Button
      type="button"
      variant={dark ? "default" : "outline"}
      size="sm"
      onClick={copy}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? "Copied" : "Copy code"}
    </Button>
  );
}

/**
 * Reviews-first pages: the deal lives on the price card itself. Event and end
 * date, the code with a copy button, and (where there is no plans popup) the
 * code terms behind a tap.
 */
export function OfferCode({
  code,
  terms,
  className,
}: {
  code: string;
  terms?: boolean;
  className?: string;
}) {
  const ev = usePromoEvent();
  const applied = usePromoApplied(code);
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-primary bg-primary-soft/60 px-3 py-2 text-left text-xs text-foreground",
        className,
      )}
    >
      <p className="font-bold">
        {ev.name} deal · ends {ev.endsLabel}
      </p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="min-w-0 select-all break-all font-mono text-sm font-extrabold">
          {code}
        </span>
        <SmallCopyButton code={code} />
      </div>
      <p className="text-muted-foreground">
        {applied
          ? `One-time code. ${PROMO_APPLIED_LINE}.`
          : "One-time code, enter at checkout."}
      </p>
      {terms ? (
        <details>
          <summary className="w-fit cursor-pointer list-none py-1 underline underline-offset-2 [&::-webkit-details-marker]:hidden">
            Code terms
          </summary>
          <p className="leading-relaxed text-muted-foreground">
            {promoTerms(applied)} Cash-pay when prescribed; prescribing is never
            guaranteed.
          </p>
        </details>
      ) : null}
    </div>
  );
}

/** Big dark deal card shown above the pricing cards. */
export function BlackFridayDealCard({
  offer,
  className,
}: {
  offer: BlackFridayOffer;
  className?: string;
}) {
  const ev = usePromoEvent();
  const applied = usePromoApplied(offer.code);
  // Reviews-first pages show the code on the price card instead.
  if (useReviewsFirst()) return null;
  return (
    <div
      className={cn(
        "relative mx-auto mb-10 max-w-4xl overflow-hidden rounded-3xl border-2 border-primary bg-card text-foreground shadow-soft",
        className,
      )}
    >
      <div className="relative bg-primary px-5 py-2 text-center text-xs font-bold uppercase tracking-widest text-primary-foreground">
        {ev.name} · through {ev.endsLabel}
      </div>
      <div className="relative grid gap-6 p-6 md:grid-cols-[1.2fr_1fr] md:items-center md:p-9">
        <div>
          <p className="text-4xl font-extrabold leading-none tracking-tight text-foreground md:text-5xl">
            {formatUsd(offer.discountUsd)} OFF
          </p>
          <p className="mt-2 text-lg font-bold uppercase tracking-wide md:text-xl">
            {offer.product}
          </p>
          {offer.plans && offer.plans.length > 0 ? (
            <ul className="mt-4 space-y-1.5">
              {offer.plans.map((plan) =>
                offer.monthlyFocus ? (
                  <li key={plan.label} className="text-base">
                    <s className="text-foreground/60">
                      <span className="sr-only">Regular price </span>
                      {formatUsd(plan.regularUsd / planMonths(plan))}/mo
                    </s>{" "}
                    <strong className="text-4xl font-extrabold text-foreground">
                      <span className="sr-only">Now </span>
                      {formatUsd(plan.dealUsd / planMonths(plan))}/mo
                    </strong>{" "}
                    <span className="text-foreground/80">
                      {planMonths(plan) > 1
                        ? `for ${planMonths(plan)} months with code`
                        : "with code"}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {planMonths(plan) > 1 ? (
                        <ChargedOnlyIfPrescribed
                          totalUsd={plan.dealUsd}
                          regularUsd={plan.regularUsd}
                          months={planMonths(plan)}
                        />
                      ) : (
                        <>
                          {formatUsd(plan.dealUsd)} total for the {plan.label}{" "}
                          (regularly {formatUsd(plan.regularUsd)})
                        </>
                      )}
                    </span>
                  </li>
                ) : (
                  <li key={plan.label} className="text-base">
                    <s className="text-foreground/60">
                      <span className="sr-only">Regular price </span>
                      {formatUsd(plan.regularUsd)}
                    </s>{" "}
                    <strong className="text-2xl font-bold text-foreground">
                      <span className="sr-only">Now </span>
                      {formatUsd(plan.dealUsd)}
                    </strong>{" "}
                    <span className="text-foreground/80">
                      for the {plan.label}
                    </span>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className="mt-4 text-base">On {offer.appliesTo}.</p>
          )}
        </div>
        <div className="rounded-3xl border-2 border-dashed border-primary bg-primary-soft/60 p-5 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-foreground/70">
            Your {ev.name} code
          </p>
          <p className="mt-2 select-all break-all font-mono text-lg font-extrabold text-foreground md:text-xl">
            {offer.code}
          </p>
          <div className="mt-4">
            <CopyCodeButton code={offer.code} dark />
          </div>
          <p className="mt-3 text-[11px] leading-snug text-foreground/70">
            {applied ? PROMO_APPLIED_LINE : "Enter at checkout"}
          </p>
        </div>
      </div>
      <p className="relative px-6 pb-6 text-xs leading-relaxed text-foreground/70 md:px-9">
        {promoTerms(applied)} Cash-pay when prescribed; prescribing is never
        guaranteed.
      </p>
    </div>
  );
}

/** Hero tile fields for an offer (merged into the page's PriceTile). */
export function blackFridayTile(
  offer: BlackFridayOffer,
  endsLabel: string = BLACK_FRIDAY_ENDS_LABEL,
) {
  const [first, ...rest] = offer.plans ?? [];
  if (!first) {
    return {
      price: `${formatUsd(offer.discountUsd)} off`,
      unit: `${offer.product} with code`,
      detail: `Through ${endsLabel}`,
      note: `Code ${offer.code}`,
    };
  }
  if (offer.monthlyFocus) {
    const m = planMonths(first);
    return {
      strike: `${formatUsd(first.regularUsd / m)}/mo`,
      price: `${formatUsd(first.dealUsd / m)}/mo`,
      unit: m > 1 ? `for ${m} months with code` : "with code",
      detail:
        m > 1 ? (
          <>
            <ChargedOnlyIfPrescribed
              totalUsd={first.dealUsd}
              regularUsd={first.regularUsd}
              months={m}
            />{" "}
            Save {formatUsd(offer.discountUsd)}.
          </>
        ) : (
          `${formatUsd(first.dealUsd)} total (regularly ${formatUsd(first.regularUsd)}) · save ${formatUsd(offer.discountUsd)}`
        ),
      note: `Code ${offer.code}`,
    };
  }
  const firstMonths = planMonths(first);
  return {
    strike: formatUsd(first.regularUsd),
    price: formatUsd(first.dealUsd),
    unit: `for the ${first.label} with code`,
    detail: (
      <>
        {rest.length > 0
          ? `Save ${formatUsd(offer.discountUsd)}. Or ${formatUsd(rest[0]!.dealUsd)} for the ${rest[0]!.label} (regularly ${formatUsd(rest[0]!.regularUsd)})`
          : `Save ${formatUsd(offer.discountUsd)} through ${endsLabel}`}
        {firstMonths > 1 ? (
          <>
            {" "}
            <ChargedOnlyIfPrescribed
              totalUsd={first.dealUsd}
              regularUsd={first.regularUsd}
              months={firstMonths}
            />
          </>
        ) : null}
      </>
    ),
    note: `Code ${offer.code}`,
  };
}

/** The event name ("Black Friday" by default) in a gradient for headlines. */
export function BlackFridayText() {
  const ev = usePromoEvent();
  return (
    <span
      className={cn(
        ev.gradient,
        "bg-clip-text text-transparent [-webkit-box-decoration-break:clone] [box-decoration-break:clone]",
      )}
    >
      {ev.name}
    </span>
  );
}

/** Black Friday offers for hub pages that sell several products. */
export function BlackFridayHubOffers({
  offers,
  title,
}: {
  offers: readonly BlackFridayOffer[];
  title?: string;
}) {
  const ev = usePromoEvent();
  if (useReviewsFirst()) {
    return (
      <section
        aria-label={`${ev.name} codes`}
        className="veya-container grid max-w-3xl gap-3 py-6 sm:grid-cols-3"
      >
        {offers.map((o) => (
          <div key={`${o.code}-${o.product}`}>
            <p className="mb-1 text-sm font-semibold text-foreground">
              {formatUsd(o.discountUsd)} off {o.product}
            </p>
            <OfferCode code={o.code} terms />
          </div>
        ))}
      </section>
    );
  }
  return (
    <section className="bg-background pb-4 pt-12 md:pt-16">
      <div className="veya-container">
        <h2 className="text-balance text-center text-3xl font-bold text-foreground md:text-4xl">
          <BlackFridayText /> offers
        </h2>
        <p className="sr-only">{title ?? `${ev.name} offers`}</p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {offers.map((o) => (
            <BlackFridayDealCard
              key={`${o.code}-${o.product}`}
              offer={o}
              className="mb-0 max-w-none"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** The offer and plan that apply to a plan label such as "3-month plan". */
export function bfPlanFor(
  offers: BlackFridayOffers | undefined,
  label: string,
): { offer: BlackFridayOffer; plan: BlackFridayPlan } | undefined {
  for (const offer of asOffers(offers)) {
    const plan = offer.plans?.find((p) => p.label === label);
    if (plan) return { offer, plan };
  }
  return undefined;
}

/** Compact "Black Friday price" line for cards that are not rebuilt. */
export function BlackFridayPriceLine({
  offer,
  plan,
  className,
  inLink,
}: {
  offer: BlackFridayOffer;
  plan: BlackFridayPlan;
  className?: string;
  /** Set when the line sits inside a link, where a button is not allowed. */
  inLink?: boolean;
}) {
  const m = planMonths(plan);
  const reviewsFirst = useReviewsFirst();
  if (reviewsFirst && !inLink) {
    return (
      <div className={cn("text-sm text-foreground", className)}>
        <p>
          <s className="text-muted-foreground">
            <span className="sr-only">Regular price </span>
            {formatUsd(plan.regularUsd / m)}/mo
          </s>{" "}
          <strong className="text-xl">
            <span className="sr-only">Now </span>
            {formatUsd(plan.dealUsd / m)}/mo
          </strong>{" "}
          {m > 1 ? `for ${m} months ` : ""}with code
        </p>
        <p className="mb-2 text-xs text-muted-foreground">
          {m > 1 ? (
            <ChargedOnlyIfPrescribed
              totalUsd={plan.dealUsd}
              regularUsd={plan.regularUsd}
              months={m}
            />
          ) : (
            `${formatUsd(plan.dealUsd)} total for the ${plan.label}`
          )}
        </p>
        <OfferCode code={offer.code} />
      </div>
    );
  }
  if (offer.monthlyFocus) {
    return (
      <p
        className={cn(
          "rounded-xl bg-primary-soft/70 px-3 py-2 text-sm text-foreground ring-1 ring-primary/40",
          className,
        )}
      >
        <BlackFridayText />:{" "}
        <s className="text-muted-foreground">
          <span className="sr-only">Regular price </span>
          {formatUsd(plan.regularUsd / m)}/mo
        </s>{" "}
        <strong className="text-xl">
          <span className="sr-only">Now </span>
          {formatUsd(plan.dealUsd / m)}/mo
        </strong>{" "}
        {m > 1 ? `for ${m} months ` : ""}with code{" "}
        <span className="select-all font-mono text-xs font-bold">
          {offer.code}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {m > 1 ? (
            <ChargedOnlyIfPrescribed
              totalUsd={plan.dealUsd}
              regularUsd={plan.regularUsd}
              months={m}
            />
          ) : (
            <>
              {formatUsd(plan.dealUsd)} total for the {plan.label} (regularly{" "}
              {formatUsd(plan.regularUsd)})
            </>
          )}
        </span>
      </p>
    );
  }
  return (
    <p
      className={cn(
        "rounded-xl bg-primary-soft/70 px-3 py-2 text-sm text-foreground ring-1 ring-primary/40",
        className,
      )}
    >
      <BlackFridayText />:{" "}
      <s className="text-muted-foreground">
        <span className="sr-only">Regular price </span>
        {formatUsd(plan.regularUsd)}
      </s>{" "}
      <strong className="text-base">
        <span className="sr-only">Now </span>
        {formatUsd(plan.dealUsd)}
      </strong>{" "}
      for the {plan.label} with code{" "}
      <span className="select-all font-mono text-xs font-bold">
        {offer.code}
      </span>
    </p>
  );
}

/** One-line summary of the GLP-1 pricing for the active event, for hero strips. */
export function promoLine(ev: PromoEvent = PROMO_EVENTS["black-friday"]) {
  return `${ev.name}: Semaglutide ${formatUsd(
    (BLACK_FRIDAY_OFFERS.semaglutide.plans?.[0]?.dealUsd ?? 0) / 3,
  )}/mo, Tirzepatide ${formatUsd(
    (BLACK_FRIDAY_OFFERS.tirzepatide.plans?.[0]?.dealUsd ?? 0) / 3,
  )}/mo on 3-month plans with codes`;
}

/** {@link withPromoGlpPricing} applied to FAQ items for the active event. */
export function useBlackFridayFaq<T extends { q: string; a: string }>(
  items: readonly T[],
): T[] {
  const ev = usePromoEvent();
  return items.map((item) => ({
    ...item,
    a: withPromoGlpPricing(item.a, ev),
  }));
}

const COMPACT_ROWS = [
  {
    name: "Semaglutide",
    to: "/semaglutide/",
    offer: BLACK_FRIDAY_OFFERS.semaglutide,
  },
  {
    name: "Tirzepatide",
    to: "/tirzepatide/",
    offer: BLACK_FRIDAY_OFFERS.tirzepatide,
  },
  { name: "ED Mints", to: "/ed-mints/", offer: BLACK_FRIDAY_OFFERS.edMints },
  {
    name: "Sildenafil",
    to: "/sildenafil/",
    offer: BLACK_FRIDAY_OFFERS.sildenafil,
  },
  {
    name: "Tadalafil",
    to: "/tadalafil/",
    offer: BLACK_FRIDAY_OFFERS.tadalafil,
  },
  {
    name: "Finasteride",
    to: "/oral-finasteride/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.finasteride,
  },
  {
    name: "Oral minoxidil",
    to: "/oral-minoxidil-men/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.minoxidil,
  },
  {
    name: "Hair loss spray",
    to: "/hair-loss-spray-men/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.hairSprayMen,
  },
  { name: "NAD+", to: "/nad-plus/", offer: BLACK_FRIDAY_PRODUCT_OFFERS.nad },
  {
    name: "Sermorelin",
    to: "/sermorelin/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.sermorelin,
  },
  { name: "MOTS-C", to: "/mots-c/", offer: BLACK_FRIDAY_PRODUCT_OFFERS.motsC },
  {
    name: "BPC-157 (3-month)",
    to: "/bpc-157/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.bpc157[0],
  },
  {
    name: "BPC-157 (1-month)",
    to: "/bpc-157/",
    offer: BLACK_FRIDAY_PRODUCT_OFFERS.bpc157[1],
  },
  // Paused, see product-availability.ts:
  // { name: "GHK-Cu", to: "/ghk-cu/", offer: BLACK_FRIDAY_PRODUCT_OFFERS.ghkCu },
] as const;

function SmallCopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code stays visible and selectable.
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Code copied" : `Copy code ${code}`}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
    </button>
  );
}

/**
 * Every Black Friday offer in one compact list (name, amount, code, copy), for
 * the homepage where space is tight. Each name links to its product page.
 */
export function BlackFridayCompactOffers() {
  const ev = usePromoEvent();
  const reviewsFirst = useReviewsFirst();
  const [showAll, setShowAll] = useState(false);
  return (
    <section className="bg-background pb-4 pt-10 md:pt-14">
      <div className="veya-container">
        <h2 className="text-balance text-center text-2xl font-bold text-foreground md:text-3xl">
          <BlackFridayText /> offers
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted-foreground">
          Through {ev.endsLabel}. {BLACK_FRIDAY_TERMS}
        </p>
        {reviewsFirst ? (
          <div className="mt-4 text-center">
            <Button
              type="button"
              variant="outline"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? "Hide offer codes" : "See all offer codes"}
            </Button>
          </div>
        ) : null}
        <ul
          hidden={reviewsFirst && !showAll}
          className="mt-6 grid gap-x-6 gap-y-1 rounded-3xl border-2 border-primary bg-card p-3 shadow-soft sm:grid-cols-2 md:p-5 lg:grid-cols-3"
        >
          {COMPACT_ROWS.map(({ name, to, offer }) => (
            <li
              key={`${name}-${offer.code}`}
              className="flex items-center justify-between gap-2 border-b border-border/60 py-2 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  <Link to={to} className="hover:underline">
                    {name}
                  </Link>{" "}
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                    {formatUsd(offer.discountUsd)} off
                  </span>
                </p>
                <p className="select-all truncate font-mono text-xs text-muted-foreground">
                  {offer.code}
                </p>
              </div>
              <SmallCopyButton code={offer.code} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
