/**
 * Google reviews quoted on landing pages. Rules:
 * - `quote` and `short` are verbatim excerpts of the posted review.
 * - About the process only. Never results, timelines, or a medication.
 * - First name and last initial. Only reviews Matt has approved for use, from
 *   people with no incentive or relationship to Beema Health.
 */
export const PATIENT_REVIEWS = [
  {
    name: "Sanjeet B.",
    quote:
      "This was my first time using a telehealth platform, and the process was super easy",
    short: "The process was super easy",
  },
  {
    name: "Rourke A.",
    quote: "The process was simple, convenient, and straightforward.",
    short: "Simple, convenient, and straightforward",
  },
  {
    name: "Daniel K.",
    quote:
      "Everything was clearly explained, the process was hassle-free, and I felt supported every step of the way.",
    short: "Everything was clearly explained",
  },
] as const;
