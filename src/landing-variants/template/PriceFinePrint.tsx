import { useId, useState, type ReactNode } from "react";
import { COMPOUNDED_SHORT_NOTE } from "@/lib/compounded-disclosure";
import { usePromoEvent } from "./BlackFriday";

/**
 * Short small print under the hero price on reviews-first pages. What affects
 * the price or the decision stays visible; "See details" sits at the end of
 * that sentence and reveals the rest, which is always in the HTML.
 */
export function PriceFinePrint({
  compoundedNote,
  shortNote,
  hasOffer = true,
  details,
}: {
  compoundedNote?: string;
  /** Disclosure that must stay visible, e.g. off-label use. */
  shortNote?: string;
  /** False on pages with no promo, so no end date is claimed. */
  hasOffer?: boolean;
  details: ReactNode;
}) {
  const ev = usePromoEvent();
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  // Only a compounded product gets the short note; other disclosures (FDA
  // approved generics) just move into the details.
  const compounded = compoundedNote?.includes("not FDA-approved");
  return (
    <div className="mt-3 max-w-xl text-xs leading-relaxed text-muted-foreground">
      <p>
        {hasOffer ? `Offer ends ${ev.endsLabel}. ` : null}No charge unless
        prescribed; prescribing is never guaranteed.
        {shortNote ? ` ${shortNote}` : null}
        {compounded ? ` ${COMPOUNDED_SHORT_NOTE}` : null}{" "}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((v) => !v)}
          className="whitespace-nowrap underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {open ? "Hide details" : "See details"}
        </button>
      </p>
      <p id={detailsId} hidden={!open} className="mt-1">
        {details} You won&apos;t be charged anything if you&apos;re not
        prescribed.{compoundedNote ? ` ${compoundedNote}` : null}
      </p>
    </div>
  );
}
