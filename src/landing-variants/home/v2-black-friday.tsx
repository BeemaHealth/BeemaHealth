import { PatientReviews, ReviewStrip } from "../template/PatientReviews";
import { useReviewsFirst } from "../template/reviews-first";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { ScrollProgressBar } from "@/components/site/primitives";
import { HowItWorksSteps } from "@/components/site/HowItWorksSteps";
import { LineReveal } from "@/components/home/home-motion";
import { MedicalTeamSection } from "@/components/site/MedicalTeamSection";
import { HomeHero } from "@/components/home/HomeHero";
import { TrustSignals } from "@/components/home/TrustSignals";
import { TreatmentShowcase } from "@/components/home/TreatmentShowcase";
import { WellnessLineupSection } from "@/components/home/WellnessLineupSection";
import { FreeResourcesSection } from "@/components/home/FreeResourcesSection";
import { MissionSection } from "@/components/home/MissionSection";
import { FinalCTASection } from "@/components/home/FinalCTASection";
import type { LandingVariant } from "../types";
import {
  BLACK_FRIDAY_OFFERS,
  promoLine,
  usePromoEvent,
  BlackFridayCompactOffers,
} from "../template/BlackFriday";

function HomeBlackFriday() {
  const reviewsFirst = useReviewsFirst();
  const ev = usePromoEvent();
  const block1 = (
    <>
      <TrustSignals />
    </>
  );

  const block2 = (
    <>
      <BlackFridayCompactOffers />
    </>
  );

  const block3 = (
    <>
      <HowItWorksSteps
        eyebrow={null}
        title={<LineReveal>How it works</LineReveal>}
      />
    </>
  );

  const block4 = (
    <>
      <MedicalTeamSection />
    </>
  );

  const block5 = (
    <>
      <TreatmentShowcase
        blackFriday={{
          semaglutide: BLACK_FRIDAY_OFFERS.semaglutide,
          tirzepatide: BLACK_FRIDAY_OFFERS.tirzepatide,
        }}
      />
    </>
  );

  return (
    <>
      <ScrollProgressBar />
      <MarketingLayout>
        <HomeHero promoLine={promoLine(ev)} />
        {reviewsFirst ? (
          <>
            <ReviewStrip />
            <PatientReviews />
            {block2}
            {block5}
            {block1}
            {block3}
            {block4}
          </>
        ) : (
          <>
            {block1}
            {block2}
            {block3}
            {block4}
            {block5}
          </>
        )}
        <WellnessLineupSection />
        <FreeResourcesSection />
        <MissionSection />
        <FinalCTASection promoLine={promoLine(ev)} />
      </MarketingLayout>
    </>
  );
}

export const variant: LandingVariant = {
  id: "v2-black-friday",
  label: "Black Friday 2026",
  Component: HomeBlackFriday,
};
