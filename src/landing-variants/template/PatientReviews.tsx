import { Star } from "lucide-react";
import { Marquee } from "@/components/home/home-motion";
import {
  GOOGLE_RATING_VALUE,
  GOOGLE_REVIEW_COUNT,
} from "@/lib/google-business";
import { PATIENT_REVIEWS } from "@/lib/patient-reviews";
import { NO_MEMBERSHIP_FEE_STAT } from "./proof";

/** Top-of-page line on reviews-first pages. */
export const HERO_LINE =
  "No in-person visit. Ships free in discreet packaging. Prescribed by US-licensed providers.";

const RATING_TEXT = `${GOOGLE_RATING_VALUE} on Google`;

const STRIP_ITEMS: readonly string[] = [
  `${RATING_TEXT} (${GOOGLE_REVIEW_COUNT} reviews)`,
  `"${PATIENT_REVIEWS[0].short}"`,
  "Providers licensed in all 50 states",
  `"${PATIENT_REVIEWS[1].short}"`,
  `${NO_MEMBERSHIP_FEE_STAT.value} membership fees`,
  `"${PATIENT_REVIEWS[2].short}"`,
];

function Stars() {
  return (
    <span aria-hidden className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className="size-4 fill-primary stroke-primary" />
      ))}
    </span>
  );
}

/**
 * Slow strip of review excerpts and trust points. CSS only. Under reduced
 * motion it stops, wraps, and drops the duplicate copy.
 */
export function ReviewStrip() {
  return (
    <section
      aria-label="Reviews and trust points"
      className="border-y border-border bg-muted/40 py-3"
    >
      <Marquee
        duration={40}
        className="[--marquee-gap:2rem] motion-reduce:[&>[aria-hidden]]:hidden"
        trackClassName="motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:gap-y-1"
      >
        {STRIP_ITEMS.map((item) => (
          <span
            key={item}
            className="whitespace-nowrap text-sm font-semibold text-foreground"
          >
            {item}
          </span>
        ))}
      </Marquee>
    </section>
  );
}

/** Rating, review count and three short quotes. Plain markup: no reveal. */
export function PatientReviews() {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="veya-container scroll-mt-20 py-8 md:py-14"
    >
      <h2
        id="reviews-heading"
        className="text-center text-xl font-bold text-foreground md:text-3xl"
      >
        What patients say about the process
      </h2>
      <p className="mt-2 flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
        <Stars />
        {RATING_TEXT} from {GOOGLE_REVIEW_COUNT} reviews
      </p>
      <ul className="mx-auto mt-5 grid max-w-5xl gap-3 md:grid-cols-3">
        {PATIENT_REVIEWS.map((review) => (
          <li
            key={review.name}
            className="rounded-2xl border border-border bg-card p-4 shadow-soft"
          >
            <blockquote className="text-sm leading-relaxed text-foreground">
              &ldquo;{review.quote}&rdquo;
            </blockquote>
            <p className="mt-2 text-xs font-semibold text-muted-foreground">
              {review.name}, Google review
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
