/**
 * First-visit photos to fetch while the boot splash is on screen.
 *
 * Google LCP is the largest above-the-fold element. Extra preloads and
 * `Image()` fetches compete with that file, so this module:
 * - waits on the LCP photo only
 * - starts other above-the-fold shots after that file is requested,
 *   at `fetchPriority: "low"`
 *
 * Millisecond load timing only - not PHI.
 */

import beemaMark from "@/assets/beema-mark.png";
import heroImg from "@/assets/hero.jpg";
import edMintsHeroPhoto from "@/assets/treatments/ed-mints-sildenafil-tadalafil-oxytocin-odt.webp";
import sildenafilPhoto from "@/assets/treatments/sildenafil-oral-tablets-bottle.webp";
import tadalafilPhoto from "@/assets/treatments/tadalafil-oral-tablets-bottle.webp";
import finasteridePhoto from "@/assets/treatments/finasteride-oral-tablets-bottle.webp";
import hairLossSprayMenPhoto from "@/assets/treatments/hair-loss-spray-men-bottle.webp";
import hairLossSprayWomenPhoto from "@/assets/treatments/hair-loss-spray-women-bottle.webp";
import oralMinoxidilPhoto from "@/assets/treatments/oral-minoxidil-tablets-bottle.webp";
import hrtProductLineupPhoto from "@/assets/treatments/hrt-product-lineup.webp";
import nadInjectionPhoto from "@/assets/treatments/nad-injection-vial.webp";
import sermorelinInjectionPhoto from "@/assets/treatments/sermorelin-injection-vial.webp";
import trazodonePhoto from "@/assets/treatments/trazodone-oral-tablets-bottle.webp";
import motsCInjectionPhoto from "@/assets/treatments/mots-c-injection-vial.webp";
import bpc157InjectionPhoto from "@/assets/treatments/bpc-157-injection-vial.webp";
import bpc157CapsulesPhoto from "@/assets/treatments/bpc-157-capsules-bottle.webp";
import peptideBlendPhoto from "@/assets/treatments/bpc-tb500-ghk-cu-blend-vial.webp";
import ghkCuPhoto from "@/assets/treatments/ghk-cu-injection-vial.webp";
import { LEGITSCRIPT_SEAL_SRC } from "@/lib/legitscript";
import { resolveVialImagery } from "@/lib/treatment-imagery";

/** Give up waiting so a hung LCP image cannot trap the splash. */
export const BOOT_IMAGE_WAIT_MS = 4000;

export type BootImagePriority = "high" | "low";

export type BootImageLoader = (
  url: string,
  priority?: BootImagePriority,
) => Promise<void>;

export type BootImagePreloadLink = {
  rel: "preload";
  as: "image";
  href: string;
  fetchPriority?: "high";
};

export function normalizeMarketingPath(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (!path || path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

function vialSrc(id: "semaglutide" | "tirzepatide"): string {
  return resolveVialImagery(id).src;
}

/**
 * LCP photo for this URL. The splash waits for this file (or
 * BOOT_IMAGE_WAIT_MS). Do not add extra URLs here - they delay Google LCP.
 */
export function criticalBootImageUrls(pathname: string): string[] {
  const path = normalizeMarketingPath(pathname);
  switch (path) {
    case "/":
      return [heroImg];
    case "/semaglutide":
    case "/semaglutide-houston":
      return [vialSrc("semaglutide")];
    case "/tirzepatide":
    case "/tirzepatide-houston":
      return [vialSrc("tirzepatide")];
    case "/glp-1":
    case "/glp-1-houston":
    case "/weight-loss":
      // Dual-vial hero: semaglutide renders largest/frontmost and carries
      // fetchPriority="high" as the actual LCP element - see
      // Glp1LandingPage.tsx and weight-loss.tsx. Tirzepatide is the
      // smaller/back vial in the same image, warmed at low priority below
      // instead of preloaded.
      return [vialSrc("semaglutide")];
    case "/sexual-health":
      // Front bottle in the hero collage carries fetchPriority="high".
      return [tadalafilPhoto];
    case "/ed-mints":
    case "/ed-mints-boston":
      return [edMintsHeroPhoto];
    case "/sildenafil":
    case "/sildenafil-boston":
      return [sildenafilPhoto];
    case "/tadalafil":
    case "/tadalafil-boston":
      return [tadalafilPhoto];
    case "/oral-finasteride":
      return [finasteridePhoto];
    case "/hair-loss-spray-men":
      return [hairLossSprayMenPhoto];
    case "/hair-loss-spray-women":
      return [hairLossSprayWomenPhoto];
    case "/oral-minoxidil-men":
    case "/oral-minoxidil-women":
      return [oralMinoxidilPhoto];
    case "/hrt":
      return [hrtProductLineupPhoto];
    case "/nad-plus":
      return [nadInjectionPhoto];
    case "/sermorelin":
      return [sermorelinInjectionPhoto];
    case "/trazodone":
      return [trazodonePhoto];
    case "/mots-c":
      return [motsCInjectionPhoto];
    case "/bpc-157":
      return [bpc157InjectionPhoto];
    case "/bpc-157-capsules":
      return [bpc157CapsulesPhoto];
    case "/bpc-157-tb-500-ghk-cu":
      return [peptideBlendPhoto];
    case "/ghk-cu":
      return [ghkCuPhoto];
    default:
      return [];
  }
}

/**
 * Other first-screen photos. Started after the LCP file, at low priority,
 * so they fill in during the splash without stealing the hero's bandwidth.
 */
export function warmupBootImageUrls(pathname: string): string[] {
  const path = normalizeMarketingPath(pathname);
  const critical = new Set(criticalBootImageUrls(path));
  let extra: string[] = [];
  switch (path) {
    case "/":
      extra = [
        vialSrc("semaglutide"),
        LEGITSCRIPT_SEAL_SRC,
        vialSrc("tirzepatide"),
      ];
      break;
    case "/glp-1":
    case "/glp-1-houston":
    case "/weight-loss":
      extra = [vialSrc("tirzepatide"), LEGITSCRIPT_SEAL_SRC];
      break;
    case "/sexual-health":
      extra = [sildenafilPhoto, edMintsHeroPhoto, LEGITSCRIPT_SEAL_SRC];
      break;
    case "/semaglutide":
    case "/semaglutide-houston":
      extra = [vialSrc("tirzepatide")];
      break;
    case "/tirzepatide":
    case "/tirzepatide-houston":
      extra = [vialSrc("semaglutide")];
      break;
    default:
      extra = [];
  }
  return extra.filter((url) => !critical.has(url));
}

/** `<link rel="preload" as="image">` descriptors for route `head()`. */
export function bootImagePreloadLinks(
  pathname: string,
): BootImagePreloadLink[] {
  return criticalBootImageUrls(pathname)
    .filter((href) => href !== beemaMark)
    .map((href, index) => ({
      rel: "preload" as const,
      as: "image" as const,
      href,
      ...(index === 0 ? { fetchPriority: "high" as const } : {}),
    }));
}

export const SITE_CHROME_PRELOAD_LINK: BootImagePreloadLink = {
  rel: "preload",
  as: "image",
  href: beemaMark,
};

function defaultLoadImage(
  url: string,
  priority: BootImagePriority = "high",
): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.fetchPriority = priority;
    const finish = () => resolve();
    img.onload = () => {
      if (typeof img.decode === "function") {
        void img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = url;
  });
}

/** Decode the LCP photo, or move on when the timeout elapses. */
export async function waitForBootImages(
  urls: readonly string[],
  loadImage: BootImageLoader = defaultLoadImage,
  timeoutMs: number = BOOT_IMAGE_WAIT_MS,
): Promise<void> {
  if (urls.length === 0) return;
  await Promise.race([
    Promise.all(urls.map((url) => loadImage(url, "high"))),
    new Promise<void>((resolve) => {
      setTimeout(resolve, timeoutMs);
    }),
  ]);
}

/** Low-priority photos after the LCP file is already in flight. */
export function startBootImageWarmup(
  pathname: string,
  loadImage: BootImageLoader = defaultLoadImage,
): void {
  for (const url of warmupBootImageUrls(pathname)) {
    void loadImage(url, "low");
  }
}
