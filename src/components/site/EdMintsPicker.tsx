import { CTA_IDS, type CtaId } from "@/lib/cta-ids";
import edMintsOdtPhoto from "@/assets/treatments/ed-mints-sildenafil-tadalafil-oxytocin-odt.webp";

/**
 * The live ED Mints product (2026-12-30). The two-ingredient combo and the
 * formulation-picker modal are retired: the pharmacy hub no longer
 * compounds that SKU, so every ED Mints CTA goes straight to the ODT intake.
 */
export type MintOption = {
  id: "odt";
  ctaId: CtaId;
  name: string;
  dose: string;
  photo: string;
  photoAlt: string;
  description: string;
  bullets: string[];
  profile: string;
};

export const MINT_OPTIONS: MintOption[] = [
  {
    id: "odt",
    ctaId: CTA_IDS.ed_mints_odt_hero,
    name: "Sildenafil + Tadalafil + Oxytocin",
    dose: "50mg / 20mg / 125 IU ODT",
    photo: edMintsOdtPhoto,
    photoAlt:
      "Beema Health ED Mints - Sildenafil 50mg + Tadalafil 20mg + Oxytocin 125 IU orally dissolving tablet (ODT)",
    description:
      "A 3-ingredient formula combining sildenafil, tadalafil, and oxytocin into one orally dissolving tablet.",
    bullets: [
      "3 active ingredients",
      "Orally dissolving tablet (ODT)",
      "No water needed",
    ],
    profile: "Profile: 3 active ingredients",
  },
];
