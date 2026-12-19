"use client";

import { useState } from "react";
import { Check as CheckIcon, Plus, X } from "lucide-react";
import { TONE } from "../store";
import type { ToneKey } from "../ui";

/** Big page heading shared by every page except Today. */
export function PageTitle({ eyebrow, title, sub, right }: { eyebrow: string; title: string; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pt-2 pb-1">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--dl-ink-3)] uppercase">{eyebrow}</p>
        <h1 className="dl-display mt-1 text-[40px] leading-[1.05] text-[var(--dl-ink)] sm:text-[48px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[14px] text-[var(--dl-ink-2)]">{sub}</p>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </div>
  );
}

/** Round-cornered checkbox in the planner style. */
export function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className="dl-check" data-on={on} onClick={onClick} aria-label={label} aria-pressed={on}>
      {on && <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}
    </button>
  );
}

/** A one-line "add something" form. */
export function AddRow({ placeholder, onAdd, className = "" }: { placeholder: string; onAdd: (text: string) => void; className?: string }) {
  const [text, setText] = useState("");
  return (
    <form
      className={`flex gap-2 ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim());
        setText("");
      }}
    >
      <input className="dl-input h-10 min-w-0 flex-1" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} aria-label={placeholder} />
      <button type="submit" className="dl-btn dl-btn-ghost h-10 px-3" disabled={!text.trim()} aria-label="Add">
        <Plus className="h-4 w-4" />
      </button>
    </form>
  );
}

/** Small round icon button used for remove actions. */
export function RemoveBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--dl-ink-3)] opacity-60 transition hover:bg-[var(--dl-surface-2)] hover:opacity-100">
      <X className="h-3.5 w-3.5" />
    </button>
  );
}

/** Coloured dot for a tone. */
export function Dot({ tone, size = 8 }: { tone: ToneKey; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: TONE[tone].ink }} />;
}

/** Simple bar chart: values with labels underneath. */
export function Bars({ values, labels, tone = "blue", height = 120, highlight, format }: { values: number[]; labels: string[]; tone?: ToneKey; height?: number; highlight?: number; format?: (n: number) => string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-1.5" style={{ height: height + 34 }}>
      {values.map((v, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <span className="text-[10.5px] font-semibold text-[var(--dl-ink-3)] tabular-nums">{format ? format(v) : v}</span>
          <div
            className="w-full rounded-[8px] transition-all duration-500"
            style={{ height: Math.max(4, (v / max) * height), background: i === highlight ? TONE[tone].ink : TONE[tone].soft }}
          />
          <span className="truncate text-[10.5px] font-semibold text-[var(--dl-ink-3)]">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

export const uid = () => Math.random().toString(36).slice(2, 9);
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const mondayIndex = (d: Date) => (d.getDay() + 6) % 7;
