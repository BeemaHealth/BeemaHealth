import { fmtInt } from "@shared/format.ts";

export type SourceCount = { label: string; n: number };

/** The sources grouped into an "other" box, listed next to that box. */
export function SourcePopover({
  sources,
  top,
  right,
}: {
  sources: SourceCount[];
  /** Position as percentages of the diagram, under the box's right edge. */
  top: number;
  right: number;
}) {
  return (
    <div
      role="dialog"
      aria-label="Other traffic sources"
      style={{ top: `${top}%`, right: `${right}%` }}
      className="absolute z-50 mt-1 w-64 max-w-full cursor-auto rounded-lg border border-line-strong bg-surface p-3 text-left text-xs shadow-2xl"
    >
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-faint">
        Source / medium · visitors
      </p>
      <ul className="max-h-56 space-y-1 overflow-y-auto">
        {sources.map((s) => (
          <li key={s.label} className="flex items-start justify-between gap-3">
            <span className="min-w-0 break-all text-soft">{s.label}</span>
            <span className="num font-semibold text-ink">{fmtInt(s.n)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
