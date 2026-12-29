/** The one cancellation rule, shared by every legal page that states it. */
export const REFUND_CUTOFF_SENTENCE =
  "You can cancel for a full refund any time before your order reaches the pharmacy. Once it has reached the pharmacy, it cannot be refunded, except where required by law.";

/**
 * The Beema Health payment motto, and the only way shipped copy describes
 * payment timing. Import it (or the sentence below); never paraphrase it.
 */
export const NO_CHARGE_MOTTO = "No prescription, no charge";
export const NO_CHARGE_SENTENCE = `${NO_CHARGE_MOTTO}.`;

/**
 * Legal-page statement of the motto. It keeps the patient's right to a full
 * refund of anything already collected when treatment is not prescribed.
 */
export const NO_CHARGE_POLICY_SENTENCE = `${NO_CHARGE_SENTENCE} If a licensed provider does not prescribe treatment, you owe nothing for that order, and any amount already collected for it is refunded in full.`;
