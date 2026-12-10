/**
 * Product availability switches. A page whose product is paused stays in the
 * repo (route, landing variants, pricing, CTA ids) but is unreachable: the
 * route redirects, and the sitemap, llms.txt, nav and blog links omit it.
 *
 * BPC-157 capsules: paused 2026-11-24 - no supplier. To reactivate, set to
 * true and restore the entries removed from public/sitemap.xml, public/llms.txt,
 * the Peptides nav in SiteHeader.tsx, the capsule link in the peptide
 * side-effects blog article, and the sitemap/blog test expectations.
 */
export const BPC_157_CAPSULES_AVAILABLE = false;

/** Where visitors to a paused BPC-157 capsules URL are sent. */
export const BPC_157_CAPSULES_FALLBACK_PATH = "/bpc-157/";

/**
 * GHK-Cu injection and the BPC-157 / TB-500 / GHK-Cu blend: paused 2026-12-10 -
 * peptide compliance. Injectable GHK-Cu is not in the October 2026 HHS peptide
 * policy, which also covers single-ingredient products only. To reactivate
 * (only with a written legal basis), set to true and restore the entries in
 * public/sitemap.xml, public/llms.txt, the commented-out Peptides nav lines in
 * SiteHeader.tsx and offer row in BlackFriday.tsx, the links in the peptide
 * side-effects blog article, and the sitemap/blog test expectations.
 */
export const GHK_CU_AVAILABLE = false;
export const PEPTIDE_BLEND_AVAILABLE = false;

/** Where visitors to a paused GHK-Cu or blend URL are sent. */
export const PAUSED_PEPTIDE_FALLBACK_PATH = "/bpc-157/";
