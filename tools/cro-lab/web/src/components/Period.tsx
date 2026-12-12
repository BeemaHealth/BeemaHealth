import { useCallback, useState } from "react";
import { CalendarDays } from "lucide-react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import {
  DATA_FROM,
  customPeriod,
  customRange,
  type Period,
} from "@shared/period.ts";
import { fmtDateKey } from "@shared/time.ts";
import { useLab } from "../lab.tsx";
import { today } from "../lib.ts";
import { Button, cx } from "../ui.tsx";
import { useDismiss } from "./useDismiss.ts";

const OPTIONS: { v: Period; label: string }[] = [
  { v: "1", label: "24h" },
  { v: "3", label: "3d" },
  { v: "7", label: "7d" },
  { v: "14", label: "14d" },
  { v: "30", label: "30d" },
  { v: "all", label: "All" },
];

// The calendar works in plain calendar days, so keys and Dates convert by
// their local year, month and day with no time zone shift.
const toDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toKey = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

const segment = (active: boolean) =>
  cx(
    "cursor-pointer rounded-md px-3 py-1.5 transition-colors",
    active ? "bg-raised text-ink" : "text-faint hover:text-soft",
  );

export function PeriodSelect() {
  const { period, setPeriod } = useLab();
  const picked = customRange(period);
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const root = useDismiss<HTMLDivElement>(open, close);

  const toggle = () => {
    setStart(picked?.from ?? null);
    setEnd(picked?.to ?? null);
    setOpen((o) => !o);
  };
  // First click starts a range, the second ends it, a third starts over.
  const pick = (day: string) => {
    if (start && !end) setEnd(day);
    else {
      setStart(day);
      setEnd(null);
    }
  };
  const [from, to] =
    start && end && end < start ? [end, start] : [start, end ?? start];

  return (
    <div ref={root} className="relative">
      <div
        role="group"
        aria-label="Reporting period"
        className="inline-flex rounded-lg border border-line bg-bg p-0.5 text-xs font-semibold"
      >
        {OPTIONS.map((o) => (
          <button
            key={o.v}
            aria-pressed={period === o.v}
            onClick={() => {
              setOpen(false);
              setPeriod(o.v);
            }}
            className={segment(period === o.v)}
          >
            {o.label}
          </button>
        ))}
        <button
          aria-pressed={picked !== null}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={toggle}
          className={cx(
            segment(picked !== null),
            "inline-flex items-center gap-1.5",
          )}
        >
          <CalendarDays className="size-3.5" />
          {picked
            ? `${fmtDateKey(picked.from)} - ${fmtDateKey(picked.to)}`
            : "Custom"}
        </button>
      </div>
      {open && (
        <div
          role="dialog"
          aria-label="Pick a date range"
          className="absolute right-0 z-50 mt-2 rounded-xl border border-line-strong bg-surface p-3 shadow-2xl"
        >
          <DayPicker
            mode="range"
            selected={
              from ? { from: toDate(from), to: toDate(to!) } : undefined
            }
            onSelect={(_, day) => pick(toKey(day))}
            defaultMonth={toDate(to ?? today())}
            startMonth={toDate(DATA_FROM)}
            endMonth={toDate(today())}
            disabled={[
              { before: toDate(DATA_FROM) },
              { after: toDate(today()) },
            ]}
          />
          <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-3 text-xs">
            <span className="num text-soft">
              {from
                ? `${fmtDateKey(from)} - ${fmtDateKey(to!)}`
                : "Pick a start day"}
            </span>
            <Button
              size="sm"
              variant="primary"
              disabled={!from}
              onClick={() => {
                setPeriod(customPeriod(from!, to!));
                setOpen(false);
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
