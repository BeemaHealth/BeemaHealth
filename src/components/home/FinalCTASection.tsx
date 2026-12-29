import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { HexMotif, HoverLiftButton } from "@/components/site/primitives";
import { LineReveal } from "@/components/home/home-motion";
import { Button } from "@/components/ui/button";
import { GetStartedModal } from "@/components/site/GetStartedModal";
import { CTA_IDS, resolveCta } from "@/lib/cta-ids";
import {
  FIRST_MONTH_PROMO_LINE,
  promoIncentiveLine,
} from "@/lib/marketing-copy";

/**
 * Closing homepage CTA - a solid-honey band with a vignette mesh and two
 * floating hexagon outlines behind an oversized "Ready to start?" reveal.
 */
export function FinalCTASection({ promoLine }: { promoLine?: string } = {}) {
  const cta = resolveCta(CTA_IDS.home_mid);
  const [getStartedOpen, setGetStartedOpen] = useState(false);
  return (
    <section className="pb-16 md:pb-24">
      <GetStartedModal
        open={getStartedOpen}
        onOpenChange={setGetStartedOpen}
        position="mid_page"
      />
      <div className="veya-container">
        <div className="relative overflow-hidden rounded-4xl bg-primary px-6 py-16 text-center text-primary-foreground md:px-12 md:py-24">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-mesh-primary-depth mesh-drift"
          />
          <HexMotif className="float-slow pointer-events-none absolute -left-8 -top-8 w-40 text-primary-foreground/10 md:w-56" />
          <HexMotif className="float-slower pointer-events-none absolute -bottom-10 -right-8 w-48 text-primary-foreground/10 md:w-64" />

          <div className="relative">
            <h2 className="text-balance text-4xl font-bold md:text-6xl lg:text-7xl">
              <LineReveal>Ready to start?</LineReveal>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-pretty text-base leading-relaxed text-primary-foreground/80 md:text-lg">
              Start your online visit in about a minute.{" "}
              {promoLine ? `Save with ${promoLine}` : promoIncentiveLine()}.{" "}
              {NO_CHARGE_SENTENCE} A prescription is never guaranteed.
            </p>

            <HoverLiftButton className="mt-8">
              <Button
                type="button"
                size="xl"
                className="bg-ink text-ink-foreground hover:bg-ink/85"
                onClick={() => setGetStartedOpen(true)}
              >
                {cta.label}
                <ArrowRight className="size-4" />
              </Button>
            </HoverLiftButton>
            <p className="mt-4 text-sm font-semibold text-primary-foreground">
              Offer: {promoLine ?? FIRST_MONTH_PROMO_LINE}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
