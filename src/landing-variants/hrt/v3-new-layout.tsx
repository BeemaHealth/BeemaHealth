import type { LandingVariant } from "../types";
import { HrtProductPage } from "./HrtProductPage";

/**
 * New shared landing layout (same design as the other product pages). Content
 * and FAQ match the control; layout is built by `../template`.
 */
export const variant: LandingVariant = {
  id: "v3-new-layout",
  label: "New layout (shared template)",
  Component: () => <HrtProductPage />,
};
