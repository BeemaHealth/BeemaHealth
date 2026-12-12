import { fmtInt, fmtPct } from "@shared/format.ts";
import { bySourceFunnel } from "@shared/metrics.ts";
import type { DailyRow, DownstreamRow } from "@shared/types.ts";

/** Visitors through purchases for each traffic source, most purchases first. */
export function SourceTable({
  rows,
  down,
  byCampaign,
  ranked = false,
}: {
  rows: DailyRow[];
  down: DownstreamRow[];
  byCampaign: boolean;
  /** Numbers the rows and shows each source's share of purchases. */
  ranked?: boolean;
}) {
  const sources = bySourceFunnel(rows, down, byCampaign);
  const purchases = sources.reduce((n, s) => n + s.down.purchases, 0);
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-xs">
          <thead className="text-left text-faint">
            <tr>
              {ranked && <th className="w-8 font-medium">Rank</th>}
              <th className="py-1.5 font-medium">Source / medium</th>
              <th className="font-medium">Type</th>
              <th className="text-right font-medium">Visitors</th>
              <th className="text-right font-medium">Handoffs</th>
              <th className="text-right font-medium">Handoff rate</th>
              <th className="text-right font-medium">Signups</th>
              <th className="text-right font-medium">Checkouts</th>
              <th className="text-right font-medium">Purchases</th>
              {ranked && (
                <th className="text-right font-medium">Share of purchases</th>
              )}
            </tr>
          </thead>
          <tbody>
            {sources.map((s, i) => (
              <tr
                key={s.sourceMedium + s.campaign}
                className="border-t border-line/70"
              >
                {ranked && <td className="num text-faint">{i + 1}</td>}
                <td className="py-2">
                  <p>{s.sourceMedium}</p>
                  {byCampaign && (
                    <p className="text-[11px] text-faint">{s.campaign}</p>
                  )}
                </td>
                <td className="text-soft">{s.kind}</td>
                <td className="num text-right">{fmtInt(s.totals.visitors)}</td>
                <td className="num text-right">{fmtInt(s.totals.clickers)}</td>
                <td className="num text-right">{fmtPct(s.totals.rate)}</td>
                <td className="num text-right">{fmtInt(s.down.signups)}</td>
                <td className="num text-right">{fmtInt(s.down.checkouts)}</td>
                <td
                  className={
                    s.down.purchases
                      ? "num text-right font-semibold text-teal"
                      : "num text-right"
                  }
                >
                  {fmtInt(s.down.purchases)}
                </td>
                {ranked && (
                  <td className="num text-right">
                    {fmtPct(purchases ? s.down.purchases / purchases : null)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-faint">
        Raw GA4 source / medium. Type comes only from the medium, so Facebook
        profile-link referrals are never counted as Meta ads. Signups, checkouts
        and purchases use the source on the Bask link, or the visitor's first
        source when the link has none.{" "}
        {!ranked && "Only days with handoff tracking count."}
      </p>
    </>
  );
}
