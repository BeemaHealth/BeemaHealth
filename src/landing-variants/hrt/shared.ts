import { type TreatmentFaqItem } from "@/components/site/TreatmentPageBlocks";
import type { BlackFridayOffer } from "@/landing-variants/template/BlackFriday";
import { patientQuestionsGuidance } from "@/lib/marketing-copy";
import { HRT_ESTRADIOL_TABLETS_PRICING } from "@/lib/simple-treatment-pricing";

/**
 * Promo code for women's HRT. Patients type it at Bask checkout; nothing is
 * auto-applied or stored on this site. Written once here and imported by the
 * page, the FAQ and the tests.
 */
export const HRT_PROMO_CODE = "BeemaHealth50offHRT";
export const HRT_PROMO_DISCOUNT_USD = 50;

// Head metadata, FAQ, and JSON-LD copy live here so SEO and the FAQ schema
// always match the visible questions.
export const TITLE =
  "Hormone Replacement Therapy (HRT) for Women | Beema Health";
export const DESCRIPTION =
  "Personalized prescription hormone replacement therapy for menopause and perimenopause, guided by licensed healthcare providers. Never guaranteed.";
export const SERVICE_DESCRIPTION =
  "Nationwide telehealth service connecting eligible adult women with independent licensed providers for evaluation of menopause hormone therapy. Hormone therapy is a prescription treatment; completing intake does not guarantee a prescription.";

export const FAQ_ITEMS: TreatmentFaqItem[] = [
  {
    q: "What is hormone replacement therapy (HRT)?",
    a: "Hormone replacement therapy, also called menopausal hormone therapy, uses prescription estrogen, with a progesterone-type hormone (progestogen) when a uterus is present, to treat bothersome menopause symptoms. It is prescribed for symptoms such as hot flashes and night sweats, and for vaginal dryness and discomfort. Your provider decides whether it is appropriate for you.",
  },
  {
    q: "What is the difference between perimenopause and menopause?",
    a: "Perimenopause is the transition period before menopause, when hormone levels begin to fluctuate and symptoms often start. Menopause is confirmed after 12 months without a menstrual period. Symptoms can begin during perimenopause, so you do not need to be fully in menopause to discuss treatment with a provider.",
  },
  {
    q: "What is the difference between FDA-approved and compounded hormone products?",
    a: "Some hormone therapy products are FDA-approved and some are compounded by a pharmacy. Compounded medications are not FDA-approved and are considered only when legally available and clinically appropriate. Your provider will tell you which type, if any, is recommended for you.",
  },
  {
    q: "Which formulation is right for me?",
    a: "Formulations differ in how they are taken and how much of the hormone reaches the rest of the body. Oral, gel, and cream forms are systemic, meaning they are absorbed throughout the body. Vaginal cream is localized and is mainly used for vaginal and urinary symptoms. Your provider reviews your symptoms, health history, and whether you have a uterus before recommending a formulation.",
  },
  {
    q: "Why might progesterone be prescribed with estrogen?",
    a: "If you still have a uterus, estrogen alone can thicken the uterine lining. Adding a progesterone-type hormone is used to protect the lining in people who take systemic estrogen. People who have had a hysterectomy are often prescribed estrogen alone. Your provider makes this decision based on your history.",
  },
  {
    q: "Are there risks I should know about?",
    a: "Yes. Systemic hormone therapy carries risks that depend on your age, how long it has been since menopause, your personal and family history, and the type and dose of hormone. Possible risks discussed with providers include blood clots, stroke, and breast cancer, and the risk level varies from person to person. Hormone therapy is not appropriate for everyone, and your provider reviews these risks with you before any prescription.",
  },
  {
    q: "Is there a discount on HRT through Beema Health?",
    a: `Use code ${HRT_PROMO_CODE} for $${HRT_PROMO_DISCOUNT_USD} off at checkout. Questions about your plan? ${patientQuestionsGuidance()}`,
  },
  {
    q: "Does Beema Health serve patients nationwide?",
    a: "Beema Health is available to patients in all 50 U.S. states. Eligibility is always an individual clinical decision made by a licensed provider after reviewing your health history and current medications.",
  },
];

export const WHATS_INCLUDED = [
  "Medical intake and provider review",
  "Prescription, if clinically appropriate",
  "Ongoing provider care",
  "Dedicated human customer support",
];

export const ELIGIBILITY_POINTS = [
  "Adult women",
  "Your provider reviews menopause status, symptoms, and health history",
  "Final approval rests with a licensed provider",
];

/**
 * The top price card is the 3-month plan on estradiol tablets, the lowest
 * 3-month price in the sheet. Regular: $159 for 3 months ($53/mo). With the
 * $50 code: $109 for 3 months, which is $36.33/mo.
 */
const TABLETS_3MO = HRT_ESTRADIOL_TABLETS_PRICING.quarterly;
if (!TABLETS_3MO) throw new Error("HRT estradiol tablets need a 3-month plan");
export const HRT_3MO_TOTAL_USD = TABLETS_3MO.totalUsd;
export const HRT_3MO_REGULAR_MONTHLY_USD = TABLETS_3MO.monthlyEquivalentUsd;
export const HRT_3MO_WITH_CODE_TOTAL_USD =
  HRT_3MO_TOTAL_USD - HRT_PROMO_DISCOUNT_USD;
export const HRT_3MO_WITH_CODE_MONTHLY_USD =
  Math.round((HRT_3MO_WITH_CODE_TOTAL_USD / 3) * 100) / 100;

/** The HRT offer, used by the holiday variants and the control's pricing. */
export const HRT_BLACK_FRIDAY_OFFER: BlackFridayOffer = {
  product: "HRT",
  discountUsd: HRT_PROMO_DISCOUNT_USD,
  code: HRT_PROMO_CODE,
  appliesTo: "your 3-month HRT plan",
  monthlyFocus: true,
  plans: [
    {
      label: "3-month plan",
      regularUsd: HRT_3MO_TOTAL_USD,
      dealUsd: HRT_3MO_WITH_CODE_TOTAL_USD,
    },
  ],
};
