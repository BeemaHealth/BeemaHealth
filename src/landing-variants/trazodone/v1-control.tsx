import { NO_CHARGE_SENTENCE } from "@/lib/refund-policy";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { SimpleTreatmentPricingCard } from "@/components/site/TreatmentPageBlocks";
import {
  TRAZODONE_PRICING,
  formatSimpleQuarterlyStartingAt,
} from "@/lib/simple-treatment-pricing";
import trazodonePhoto from "@/assets/treatments/trazodone-oral-tablets-bottle.webp";
import { formatUsd } from "@/lib/medication-pricing";
import type { LandingVariant } from "../types";
import { ProductPage } from "../template/ProductPage";
import { TalkToProviderBody } from "../template/blocks";
import {
  BOXED_WARNING,
  ELIGIBILITY_POINTS,
  FAQ_ITEMS,
  OFF_LABEL_SHORT,
  OFF_LABEL_STATEMENT,
} from "./shared";

/** Control for trazodone, built on the shared new landing layout. */
function Control() {
  const { monthlyUsd, quarterly } = TRAZODONE_PRICING;
  const threeMonthNote =
    quarterly &&
    `${formatUsd(quarterly.totalUsd)} for 3 months, vs ${formatUsd(monthlyUsd * 3)} paying monthly`;
  return (
    <ProductPage
      faqItems={FAQ_ITEMS}
      config={{
        pagePath: "/trazodone/",
        heroCtaId: "trazodone_hero",
        footerCtaId: "trazodone_footer",
        name: "trazodone",
        h1: "Trazodone for sleep, online",
        lead: "Trouble sleeping? Answer a private health questionnaire and a licensed provider reviews it. If appropriate, generic trazodone ships to your door. Use for sleep is off-label. Prescribing is never guaranteed.",
        image: {
          src: trazodonePhoto,
          alt: "Bottle of generic trazodone oral tablets",
          width: 720,
          height: 900,
        },
        tile: {
          name: "Generic trazodone",
          price: `from ${formatSimpleQuarterlyStartingAt(TRAZODONE_PRICING)}`,
          unit: "On a 3-month plan",
          detail: threeMonthNote,
        },
        proofThird: {
          value: "Rx",
          label: "Licensed provider review",
          stars: false,
        },
        pricingDescription: `A licensed provider reviews your intake first. ${NO_CHARGE_SENTENCE}`,
        pricingCard: (
          <SimpleTreatmentPricingCard
            label="trazodone"
            pricing={TRAZODONE_PRICING}
            interactive
            className="h-full"
          />
        ),
        eligibility: {
          intro:
            "Not everyone qualifies. Your provider weighs your sleep concerns, health history, current medications, and applicable state law before making an independent decision.",
          points: ELIGIBILITY_POINTS,
        },
        whatIs: {
          title: "What is trazodone?",
          body: (
            <>
              <p>
                Trazodone is a prescription tablet that affects serotonin in the
                brain. It often causes drowsiness, which is why some providers
                prescribe it at bedtime for people who have trouble sleeping.
              </p>
              <p>{OFF_LABEL_STATEMENT}</p>
              <p>
                Beema Health offers generic trazodone for sleep only. Whether it
                is an appropriate option, and at what dose, is a decision your
                licensed provider makes individually. Results vary.
              </p>
            </>
          ),
        },
        disclosure: OFF_LABEL_STATEMENT,
        shortDisclosure: OFF_LABEL_SHORT,
        noPromo: true,
        safetyCards: [
          {
            icon: ShieldAlert,
            title: "Boxed warning: suicidal thoughts and behaviors",
            body: BOXED_WARNING,
          },
          {
            icon: ShieldCheck,
            title: "Other serious risks",
            body: "Trazodone can cause serotonin syndrome, heart rhythm changes, low blood pressure and fainting, bleeding, low sodium, manic episodes, and angle-closure glaucoma. An erection lasting more than 4 hours is an emergency. Do not stop suddenly without talking to your provider.",
          },
          {
            icon: ShieldCheck,
            title: "Talk to your provider",
            body: (
              <TalkToProviderBody extra="Include your full medical and mental health history, and every medication and supplement you take, in your intake questionnaire." />
            ),
          },
        ],
        faqTitle: "Sleep care, pricing, and getting started",
        faqDescription:
          "Straight answers about how online sleep care works with Beema Health.",
      }}
    />
  );
}

export const variant: LandingVariant = {
  id: "v1-control",
  label: "Control (new layout)",
  Component: Control,
};
