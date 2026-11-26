import { Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { fmtInt } from "@shared/format.ts";
import { denverDate, fmtDateTime } from "@shared/time.ts";
import type { PurchaseRecord, StageMatch } from "@shared/types.ts";
import { api, ApiError } from "../api.ts";
import { useLab } from "../lab.tsx";
import { PeriodSelect } from "../components/Period.tsx";
import { periodLabel, rangeFor } from "../lib.ts";
import { Card, CopyButton, Empty, Skeleton } from "../ui.tsx";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

/** "11 min", "3 hr 5 min" or "2 days" between two ISO instants. */
function elapsed(from: string, to: string): string {
  const min = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
  if (min < 60) return `${min} min`;
  if (min < 48 * 60) return `${Math.floor(min / 60)} hr ${min % 60} min`;
  return `${Math.round(min / 1440)} days`;
}

function Step({ at, match }: { at: string | null; match: StageMatch | null }) {
  if (!at) return <span className="text-faint">Not matched</span>;
  return (
    <>
      <p className="num whitespace-nowrap">{fmtDateTime(at)}</p>
      <p className="text-[11px] text-faint">
        {match === "click-id" ? "Same ad click" : "Likely, same device"}
      </p>
    </>
  );
}

export function PurchasesView() {
  const { state, mode, period, refreshedAt } = useLab();
  const [all, setAll] = useState<PurchaseRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api.purchases(mode).then(
      (r) => {
        if (!current) return;
        setAll(r.purchases);
        setError(null);
      },
      (e) => {
        if (current)
          setError(e instanceof ApiError ? e.message : "Unexpected error");
      },
    );
    return () => {
      current = false;
    };
  }, [mode, refreshedAt]);

  const { from, to } = rangeFor(period);
  const shown = (all ?? []).filter((p) => {
    const day = denverDate(p.purchasedAt);
    return day >= from && day <= to;
  });
  const sources = new Map<string, { count: number; revenue: number }>();
  for (const p of shown) {
    const s = sources.get(p.sourceMedium) ?? { count: 0, revenue: 0 };
    s.count += 1;
    s.revenue += p.value;
    sources.set(p.sourceMedium, s);
  }
  const pageTitle = (id: string | null) =>
    state!.pages.find((p) => p.id === id)?.title ?? "Unknown page";

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Purchases</h1>
          <p className="mt-1 text-xs text-faint">
            One row per order, newest first. Times are Mountain.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-faint">{periodLabel(period)}</span>
          <PeriodSelect />
        </div>
      </header>
      {error && (
        <p role="alert" className="text-sm text-rose">
          {error}
        </p>
      )}
      {!all ? (
        !error && <Skeleton className="h-56" />
      ) : shown.length === 0 ? (
        <Empty icon={<Receipt />} title="No purchases">
          {mode === "demo"
            ? "Demo data has no orders. Switch to Live data."
            : "No purchases were recorded in this period."}
        </Empty>
      ) : (
        <>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">
              Purchases by source ({fmtInt(shown.length)} orders)
            </h2>
            <table className="w-full max-w-xl text-xs">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-1.5 font-medium">Source / medium</th>
                  <th className="text-right font-medium">Purchases</th>
                  <th className="text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {[...sources.entries()]
                  .sort(([, a], [, b]) => b.revenue - a.revenue)
                  .map(([name, s]) => (
                    <tr key={name} className="border-t border-line/70">
                      <td className="py-2">{name}</td>
                      <td className="num text-right">{fmtInt(s.count)}</td>
                      <td className="num text-right">{money(s.revenue)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Card>
          <Card className="overflow-x-auto p-5">
            <table className="w-full min-w-[1000px] text-xs">
              <thead className="text-left text-faint">
                <tr>
                  <th className="py-1.5 font-medium">Purchased</th>
                  <th className="font-medium">Signed up</th>
                  <th className="font-medium">Checkout</th>
                  <th className="font-medium">Source / campaign / ad</th>
                  <th className="font-medium">Product</th>
                  <th className="text-right font-medium">Amount</th>
                  <th className="pl-4 font-medium">Order</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p, i) => (
                  <tr
                    key={p.orderId ?? `${p.purchasedAt}-${i}`}
                    className="border-t border-line/70 align-top"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="num whitespace-nowrap">
                        {fmtDateTime(p.purchasedAt)}
                      </p>
                      {p.signupAt && (
                        <p className="text-[11px] text-faint">
                          {elapsed(p.signupAt, p.purchasedAt)} after signup
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Step at={p.signupAt} match={p.signupMatch} />
                    </td>
                    <td className="py-2.5 pr-3">
                      <Step at={p.checkoutAt} match={p.checkoutMatch} />
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold">{p.sourceMedium}</p>
                      <p className="text-[11px] text-faint">{p.campaign}</p>
                      {p.ad && <p className="text-[11px] text-soft">{p.ad}</p>}
                    </td>
                    <td className="py-2.5 pr-3">
                      <p>{p.product || "Unknown"}</p>
                      <p className="text-[11px] text-faint">
                        {pageTitle(p.pageId)}
                      </p>
                    </td>
                    <td className="num py-2.5 text-right font-semibold">
                      {money(p.value)}
                    </td>
                    <td className="py-2 pl-4">
                      {p.orderId ? (
                        <CopyButton text={p.orderId} label="Copy order ID" />
                      ) : (
                        <span className="text-faint">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
      <p className="max-w-3xl text-xs text-faint">
        No names or contact details are shown. To see who bought, look up the
        order ID in Bask. GTM Preview, local and Bask draft-page orders are left
        out, but other test orders can still appear.
      </p>
    </div>
  );
}
