import { type TreatmentFaqItem } from "@/components/site/TreatmentPageBlocks";
import {
  TRAZODONE_PRICING,
  formatSimpleQuarterlyStartingAt,
  simplePricingSentence,
} from "@/lib/simple-treatment-pricing";
import { patientQuestionsGuidance } from "@/lib/marketing-copy";

// Head metadata, FAQ, and reviewed copy stay identical across variants: SEO,
// JSON-LD, and ad-policy-reviewed copy do not change when the page body is swapped.
//
// Trazodone is offered for sleep only. Its FDA approval is for major depressive
// disorder, so every surface that mentions sleep must keep the off-label
// statement, and the page must keep the boxed warning.
export const OFF_LABEL_STATEMENT =
  "Trazodone is FDA-approved to treat major depressive disorder. It is not FDA-approved as a sleep medication, so prescribing it for sleep is an off-label use.";

export const OFF_LABEL_SHORT = "Use for sleep is off-label.";

export const BOXED_WARNING =
  "Antidepressants, including trazodone, increased the risk of suicidal thoughts and behaviors in children, adolescents, and young adults. Anyone taking trazodone should be watched closely for worsening mood and for new suicidal thoughts or behaviors. Trazodone is not approved for use in children. If you are in crisis or thinking about harming yourself, call or text 988, or call 911.";

export const TITLE = "Trazodone for Sleep Online | Beema Health";
export const DESCRIPTION = `Generic trazodone for sleep (off-label), reviewed by licensed providers. From ${formatSimpleQuarterlyStartingAt(TRAZODONE_PRICING)} on a 3-month plan. Prescribing is never guaranteed.`;
export const SERVICE_DESCRIPTION =
  "Nationwide telehealth service connecting eligible adults with independent licensed providers for evaluation of sleep concerns and, when appropriate, off-label generic trazodone. Completing intake does not guarantee a prescription.";

export const FAQ_ITEMS: TreatmentFaqItem[] = [
  {
    q: "Is trazodone approved as a sleep medication?",
    a: `No. ${OFF_LABEL_STATEMENT} Off-label prescribing is a legal and common medical practice, and a licensed provider decides whether it is appropriate for you.`,
  },
  {
    q: "How does online sleep care through Beema Health work?",
    a: "Care starts with completing a private medical questionnaire covering your sleep, health history, mental health history, and current medications. A licensed provider reviews it and independently decides whether trazodone may be appropriate for you; prescribing is never guaranteed. Beema Health offers trazodone for sleep only, not to treat depression.",
  },
  {
    q: "What are the common side effects of trazodone?",
    a: "Common side effects include drowsiness, next-day grogginess, dizziness, headache, dry mouth, and nausea. Do not drive or operate machinery until you know how it affects you, and avoid alcohol and other sedatives unless your provider says otherwise.",
  },
  {
    q: "Who should not take trazodone?",
    a: "Do not take trazodone if you take an MAOI or have taken one in the past 14 days, including linezolid or intravenous methylene blue. Tell your provider about a history of bipolar disorder or suicidal thoughts, heart rhythm problems or a recent heart attack, bleeding problems, low sodium, glaucoma, liver or kidney disease, pregnancy or breastfeeding, and every medication and supplement you take.",
  },
  {
    q: "How much does trazodone cost through Beema Health?",
    a: `${simplePricingSentence("Generic trazodone through Beema Health", TRAZODONE_PRICING)} The 50 mg and 100 mg tablets cost the same. Questions about your plan? ${patientQuestionsGuidance()}`,
  },
  {
    q: "Does Beema Health serve patients nationwide?",
    a: "Yes, Beema Health is available to patients in all 50 U.S. states. Eligibility is always an individual clinical decision made by a licensed provider after reviewing your health history and current medications.",
  },
];

export const ELIGIBILITY_POINTS = [
  "Adults 18 and older",
  "Eligibility considers sleep, mental health history, and current medications",
  "Not for anyone taking an MAOI",
  "Final approval rests with a licensed provider",
];
