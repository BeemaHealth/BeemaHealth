import { ShieldCheck } from "lucide-react";
import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { formatUsd } from "@/lib/medication-pricing";
import { SurfaceCard } from "@/components/site/primitives";
import {
  OfferCode,
  type BlackFridayOffer,
} from "@/landing-variants/template/BlackFriday";
import { ProductPage } from "@/landing-variants/template/ProductPage";
import { TalkToProviderBody } from "@/landing-variants/template/blocks";
import hrtProductLineupPhoto from "@/assets/treatments/hrt-product-lineup.webp";
import {
  ELIGIBILITY_POINTS,
  FAQ_ITEMS,
  HRT_BLACK_FRIDAY_OFFER,
  HRT_PROMO_CODE,
  HRT_3MO_REGULAR_MONTHLY_USD,
  HRT_3MO_WITH_CODE_MONTHLY_USD,
  HRT_3MO_WITH_CODE_TOTAL_USD,
} from "./shared";

/**
 * Lowest-price card: the starting monthly price, struck through, then the
 * price after the code. The final price depends on the options the patient
 * chooses in the questionnaire, so nothing else is listed here.
 */
function pricingCardFor(offer?: BlackFridayOffer) {
  return (
    <SurfaceCard className="h-full">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        3-month plan, starting at
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <span className="text-2xl font-medium text-muted-foreground line-through">
          {formatUsd(HRT_3MO_REGULAR_MONTHLY_USD)}/mo
        </span>
        <span className="text-5xl font-bold leading-none text-foreground">
          {formatUsd(HRT_3MO_WITH_CODE_MONTHLY_USD)}
          <span className="text-lg font-medium text-muted-foreground">
            {" "}
            /mo
          </span>
        </span>
      </div>
      <p className="mt-4 text-sm text-foreground">
        {formatUsd(HRT_3MO_WITH_CODE_TOTAL_USD)} for 3 months with code{" "}
        <span className="rounded-md bg-accent px-2 py-0.5 font-mono font-semibold text-accent-foreground">
          {offer?.code ?? HRT_PROMO_CODE}
        </span>
      </p>
      {offer ? <OfferCode code={offer.code} terms className="mt-5" /> : null}
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Your final price depends on the options you choose in the questionnaire.{" "}
        {NO_CHARGE_SENTENCE}
      </p>
    </SurfaceCard>
  );
}

function WhatIsHrt() {
  return (
    <>
      <p>
        Perimenopause is the transition before menopause. Estrogen levels begin
        to fluctuate and often fall, which can cause symptoms for several years.
        Menopause is confirmed after 12 consecutive months without a period.
      </p>
      <p>
        Hormone replacement therapy replaces some of the estrogen (and, when
        needed, progesterone) your body no longer makes in the same amounts. It
        is FDA-approved for moderate to severe hot flashes and for vulvar and
        vaginal changes caused by menopause.
      </p>
      <p className="font-semibold text-foreground">It may help with:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Hot flashes and night sweats</li>
        <li>Vaginal dryness and discomfort</li>
        <li>Bone thinning, in some people</li>
      </ul>
      <p>
        Some formulations are FDA-approved and some are compounded. Compounded
        medications are not FDA-approved and are considered only when legally
        available and clinically appropriate. Your provider chooses the
        formulation that fits your symptoms and health history.
      </p>
    </>
  );
}

/**
 * The HRT page on the shared product template, the same structure as every
 * other product page. The control shows the lowest price with the code; the
 * holiday variants pass `blackFriday` to add the event deal card.
 */
export function HrtProductPage({
  blackFriday,
}: {
  blackFriday?: BlackFridayOffer;
}) {
  return (
    <ProductPage
      faqItems={FAQ_ITEMS}
      blackFriday={blackFriday}
      config={{
        pagePath: "/hrt/",
        heroCtaId: "hrt_hero",
        footerCtaId: "hrt_footer",
        name: "hormone replacement therapy",
        h1: "Personalized Hormone Replacement Therapy for Women",
        lead: "Explore personalized prescription treatment for menopause and perimenopause, guided by licensed healthcare providers. Answer a private health questionnaire online and a licensed provider reviews it. If hormone therapy is appropriate for you, your provider chooses the formulation for your symptoms. Results vary. Prescribing is never guaranteed.",
        disclosure:
          "Some formulations are FDA-approved and some are compounded. Compounded medications are not FDA-approved and are considered only when legally available and clinically appropriate.",
        image: {
          src: hrtProductLineupPhoto,
          alt: "Beema Health hormone therapy product lineup: hormone cream, estradiol gel, vaginal cream, estradiol tablets, and progesterone capsules",
          width: 1024,
          height: 1200,
        },
        tile: {
          name: "3-month plan, starting at",
          strike: `${formatUsd(HRT_3MO_REGULAR_MONTHLY_USD)}/mo`,
          price: `${formatUsd(HRT_3MO_WITH_CODE_MONTHLY_USD)}/mo`,
          unit: `${formatUsd(HRT_3MO_WITH_CODE_TOTAL_USD)} for 3 months with code`,
          note: HRT_PROMO_CODE,
        },
        proofThird: {
          value: "Women's",
          label: "Menopause care",
          stars: false,
        },
        pricingDescription: `A licensed provider reviews your intake first. ${NO_CHARGE_SENTENCE}`,
        pricingCard: pricingCardFor(blackFriday),
        eligibility: {
          intro:
            "Not everyone qualifies. Your provider weighs your symptoms, health history, current medications, and applicable state law before making an independent decision.",
          points: ELIGIBILITY_POINTS,
        },
        whatIs: {
          title: "Understanding menopause and hormone therapy",
          body: <WhatIsHrt />,
        },
        safetyCards: [
          {
            icon: ShieldCheck,
            title: "Risks and side effects",
            body: "Systemic hormone therapy carries risks that depend on your age, time since menopause, and personal and family history. Possible risks include blood clots, stroke, and breast cancer in some people. Common side effects include breast tenderness, headaches, bloating, and irregular bleeding in the early months. Your provider reviews contraindications before any prescription.",
          },
          {
            icon: ShieldCheck,
            title: "Talk to your provider",
            body: (
              <TalkToProviderBody extra="Include your full medical history, medications, and any history of breast cancer, blood clots, stroke, heart attack, liver disease, or unexplained vaginal bleeding in your intake." />
            ),
          },
        ],
        faqTitle: "Menopause care, formulations, and getting started",
        faqDescription:
          "Straight answers about hormone therapy and how care works with Beema Health.",
      }}
    />
  );
}
