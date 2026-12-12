import { useState } from "react";
import { downstreamTotals } from "@shared/metrics.ts";
import { fmtInt } from "@shared/format.ts";
import type {
  DailyRow,
  DownstreamRow,
  PageDef,
  PageGroup,
} from "@shared/types.ts";
import { SourceTable } from "./SourceTable.tsx";

type Scope = "all" | PageGroup;

const SCOPES: { key: Scope; label: string }[] = [
  { key: "all", label: "All purchases" },
  { key: "landing", label: "Landing pages only" },
  { key: "product", label: "Product pages only" },
];

/**
 * Traffic sources ranked by purchases over the picked dates. "All purchases"
 * includes those with no tracked page, so it matches the Purchases view.
 */
export function PurchaseSources({
  pages,
  rows,
  down,
}: {
  pages: PageDef[];
  /** Page rows and Bask events already limited to the picked dates. */
  rows: DailyRow[];
  down: DownstreamRow[];
}) {
  const [scope, setScope] = useState<Scope>("all");
  const ids = new Set(
    pages.filter((p) => scope === "all" || p.group === scope).map((p) => p.id),
  );
  const scopedRows = rows.filter((r) => ids.has(r.pageId));
  const scopedDown =
    scope === "all"
      ? down
      : down.filter((r) => r.pageId !== null && ids.has(r.pageId));
  const shown = downstreamTotals(scopedDown).purchases;
  const total = downstreamTotals(down).purchases;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Purchase sources</h3>
          <p className="text-[11px] text-faint">
            {fmtInt(shown)} of {fmtInt(total)} purchases in these dates. Ranked
            by purchases, then checkouts, then visitors.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-faint">
          Show
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
            className="rounded-md border border-line-strong bg-bg px-2 py-1 text-xs text-ink"
          >
            {SCOPES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <SourceTable
        rows={scopedRows}
        down={scopedDown}
        byCampaign={false}
        ranked
      />
    </div>
  );
}
