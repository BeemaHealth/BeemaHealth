import type { LandingVariant } from "../types";
import { HrtProductPage } from "./HrtProductPage";

/**
 * Control: the HRT page on the shared product template, the same structure as
 * every other product page. Launched 2026-12-29. Other variants in this folder
 * are built from this layout.
 */
export const variant: LandingVariant = {
  id: "v1-control",
  label: "Control (original page)",
  Component: () => <HrtProductPage />,
};
