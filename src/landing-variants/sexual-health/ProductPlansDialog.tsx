import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FullScreenMobileDialogContent } from "@/components/site/FullScreenMobileDialog";
import type { resolveCta } from "@/lib/cta-ids";
import { formatUsd } from "@/lib/medication-pricing";
import type { ProductPricing } from "./pricing";
import {
  BLACK_FRIDAY_TERMS,
  OfferCode,
  type BlackFridayOffer,
} from "../template/BlackFriday";
import { useReviewsFirst } from "../template/reviews-first";

/**
 * "All doses and plans" button for a product card. Opens a popup with the
 * dose-by-dose 3-month and 1-month prices and a "Get started with <drug>"
 * button that goes straight to that drug's questionnaire. The CTA comes from
 * resolveCta() with the product's sexual_health_* id, so the handoff carries
 * that cta_id and the page-wide stamp adds src_page.
 */
export function ProductPlansDialog({
  name,
  pricing,
  cta,
  blackFriday,
  onStart,
}: {
  name: string;
  pricing: ProductPricing;
  cta?: ReturnType<typeof resolveCta>;
  /** Used instead of `cta` when the next step is a picker (ED Mints). */
  onStart?: () => void;
  /** Opt-in: show every plan with the coupon taken off. */
  blackFriday?: BlackFridayOffer;
}) {
  const [open, setOpen] = useState(false);
  const reviewsFirst = useReviewsFirst();
  const groups = [
    { label: "3-month plan", lines: pricing.quarterly },
    { label: "1-month plan", lines: pricing.monthly },
  ] as const;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="mt-4 h-11 w-full"
        onClick={() => setOpen(true)}
      >
        All doses and plans
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <FullScreenMobileDialogContent>
          <DialogHeader>
            <DialogTitle className="text-center text-2xl sm:text-3xl">
              {name} doses and plans
            </DialogTitle>
            <DialogDescription className="text-center">
              Cash-pay when prescribed. Your provider decides the dose.
              {blackFriday
                ? ` Prices shown with code ${blackFriday.code} applied at checkout.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </p>
                <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
                  {group.lines.map((line) => (
                    <li
                      key={line.dose}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <span className="text-foreground">
                        {line.dose}
                        {line.tablets ? (
                          <span className="text-muted-foreground">
                            {" "}
                            &middot; {line.tablets} tablets
                          </span>
                        ) : null}
                      </span>
                      <span className="text-base font-bold text-foreground">
                        {blackFriday ? (
                          <>
                            <s className="mr-1.5 text-sm font-normal text-muted-foreground">
                              <span className="sr-only">Regular price </span>
                              {formatUsd(line.usd)}
                            </s>
                            <span className="sr-only">Now </span>
                            {formatUsd(line.usd - blackFriday.discountUsd)}
                            {group.label === "3-month plan" ? (
                              <span className="block text-xs font-medium text-muted-foreground">
                                {formatUsd(
                                  (line.usd - blackFriday.discountUsd) / 3,
                                )}
                                /mo for 3 months. {NO_CHARGE_SENTENCE}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          formatUsd(line.usd)
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {pricing.pillScheduleNote ? (
              <p className="rounded-2xl bg-primary-soft p-4 text-sm leading-relaxed text-foreground">
                {pricing.pillScheduleNote}
              </p>
            ) : null}
            {reviewsFirst && blackFriday ? (
              <>
                <OfferCode code={blackFriday.code} />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {BLACK_FRIDAY_TERMS}
                </p>
              </>
            ) : null}
          </div>

          {/* Pinned to the bottom of the full-screen sheet so it sits in thumb reach on a phone. */}
          <div className="mt-auto space-y-3 pb-2">
            {cta ? (
              <Button asChild size="xl" className="w-full">
                <Link to={cta.to} search={cta.search} onClick={cta.onClick}>
                  Get started with {name} <ArrowRight />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                size="xl"
                className="w-full"
                onClick={() => {
                  setOpen(false);
                  onStart?.();
                }}
              >
                Get started with {name} <ArrowRight />
              </Button>
            )}
            <p className="text-center text-xs text-muted-foreground">
              {NO_CHARGE_SENTENCE}
              Completing intake does not guarantee a prescription.
            </p>
          </div>
        </FullScreenMobileDialogContent>
      </Dialog>
    </>
  );
}
