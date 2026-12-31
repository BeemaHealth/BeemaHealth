import { createFileRoute, redirect } from "@tanstack/react-router";

/** Retired combo article. The live ED Mints product is the ODT only. */
export const Route = createFileRoute("/learn/ed/tadalafil-sildenafil-combo")({
  beforeLoad: () => {
    throw redirect({ to: "/ed-mints/", replace: true });
  },
});
