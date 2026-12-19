"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Panel, PanelHead, Select } from "../ui";
import { fmt, TONE, type Tone } from "../store";
import { calendarStore, KINDS, KIND_TONE, type CalEvent, type Kind } from "../data/calendar";
import { moneyStore, isPaid, money } from "../data/money";
import { familyStore } from "../data/family";
import { plansStore } from "../data/plans";
import { DAY_NAMES, Dot, iso, mondayIndex, PageTitle, RemoveBtn, Tick, uid } from "./common";

/** One thing on a day: your own events plus what other pages know. */
interface Item {
  id: string;
  title: string;
  tone: Tone;
  start?: number;
  end?: number;
  where?: string;
  source: "event" | "bill" | "birthday" | "trip";
  ev?: CalEvent;
}

function parseTime(t: string) {
  const m = t.match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}

export default function CalendarPage() {
  const cal = calendarStore.use();
  const mon = moneyStore.use();
  const fam = familyStore.use();
  const plans = plansStore.use();
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [picked, setPicked] = useState(iso(today));
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [kind, setKind] = useState<Kind>("me");
  const [weekly, setWeekly] = useState(false);

  const itemsFor = useMemo(() => {
    return (d: Date): Item[] => {
      if (!cal || !mon || !fam || !plans) return [];
      const key = iso(d);
      const out: Item[] = [];
      for (const ev of cal.events) {
        const evDate = new Date(ev.date + "T00:00:00");
        const hit = ev.date === key || (ev.weekly && d >= evDate && mondayIndex(d) === mondayIndex(evDate));
        if (hit) out.push({ id: ev.id + key, title: ev.title, tone: KIND_TONE[ev.kind], start: ev.start, end: ev.end, where: ev.where, source: "event", ev });
      }
      for (const b of mon.bills) {
        if (b.day === d.getDate() && !isPaid(b, d)) out.push({ id: "bill" + b.id + key, title: `${b.name} · ${money(b.amount)}`, tone: "sun", source: "bill" });
      }
      const mmdd = key.slice(5);
      for (const b of fam.birthdays) if (b.date === mmdd) out.push({ id: "bd" + b.id, title: `${b.name}'s birthday${b.age ? ` (${b.age})` : ""}`, tone: "pink", source: "birthday" });
      for (const t of plans.trips) if (t.date === key) out.push({ id: "trip" + t.id, title: t.name, where: t.place, tone: "coral", source: "trip" });
      return out.sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
    };
  }, [cal, mon, fam, plans]);

  if (!cal || !mon || !fam || !plans) return null;

  const first = new Date(cursor);
  const lead = mondayIndex(first);
  const daysIn = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);

  const pickedDate = new Date(picked + "T00:00:00");
  const dayItems = itemsFor(pickedDate);
  const todayKey = iso(today);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const start = parseTime(time);
    const end = parseTime(endTime) ?? (start != null ? start + 60 : undefined);
    calendarStore.update((s) => ({ ...s, events: [...s.events, { id: uid(), title: title.trim(), date: picked, start, end, kind, weekly: weekly || undefined }] }));
    setTitle("");
    setTime("");
    setEndTime("");
    setWeekly(false);
  };
  const toggle = (ev: CalEvent) => calendarStore.update((s) => ({ ...s, events: s.events.map((x) => (x.id === ev.id ? { ...x, done: !x.done } : x)) }));
  const remove = (ev: CalEvent) => calendarStore.update((s) => ({ ...s, events: s.events.filter((x) => x.id !== ev.id) }));
  const shift = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  return (
    <div className="space-y-5 pb-6">
      <PageTitle
        eyebrow="Calendar"
        title={cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        sub="Your events, plus bills, birthdays and trips from the other pages."
        right={
          <>
            <button className="dl-btn dl-btn-ghost h-10 w-10 p-0" onClick={() => shift(-1)} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              className="dl-btn dl-btn-ghost h-10 px-4"
              onClick={() => {
                setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
                setPicked(todayKey);
              }}
            >
              Today
            </button>
            <button className="dl-btn dl-btn-ghost h-10 w-10 p-0" onClick={() => shift(1)} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-3">
        {KINDS.map((k) => (
          <span key={k.id} className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--dl-ink-2)]">
            <Dot tone={k.tone} /> {k.label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel pad={false} className="p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-1 pb-2">
            {DAY_NAMES.map((d) => (
              <p key={d} className="text-center text-[11px] font-semibold tracking-[0.1em] text-[var(--dl-ink-3)] uppercase">
                {d}
              </p>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <div key={i} className="min-h-[64px] sm:min-h-[96px]" />;
              const key = iso(d);
              const items = itemsFor(d);
              const isToday = key === todayKey;
              const on = key === picked;
              return (
                <button
                  key={i}
                  onClick={() => setPicked(key)}
                  className="flex min-h-[64px] flex-col items-stretch gap-0.5 rounded-xl p-1.5 text-left transition-colors sm:min-h-[96px]"
                  style={{ background: on ? "var(--dl-primary-soft)" : "var(--dl-surface-2)", outline: isToday ? "2px solid var(--dl-primary)" : undefined }}
                >
                  <span className="text-[12px] font-bold tabular-nums" style={{ color: isToday ? "var(--dl-primary)" : "var(--dl-ink-2)" }}>
                    {d.getDate()}
                  </span>
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {items.slice(0, 3).map((it) => (
                      <span key={it.id} className="truncate rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: TONE[it.tone].soft, color: TONE[it.tone].ink, textDecoration: it.ev?.done ? "line-through" : undefined }}>
                        {it.title}
                      </span>
                    ))}
                    {items.length > 3 && <span className="px-1 text-[10px] font-semibold text-[var(--dl-ink-3)]">+{items.length - 3} more</span>}
                  </span>
                  <span className="flex flex-wrap gap-0.5 sm:hidden">
                    {items.slice(0, 4).map((it) => (
                      <Dot key={it.id} tone={it.tone} size={6} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={CalendarDays} tone="blue" title={pickedDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} sub={`${dayItems.length} ${dayItems.length === 1 ? "thing" : "things"} on`} />
          <div className="space-y-2">
            {dayItems.length === 0 && <p className="py-2 text-[13px] text-[var(--dl-ink-3)]">Nothing planned. Add something below.</p>}
            {dayItems.map((it) => (
              <div key={it.id} className="flex items-center gap-2.5 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2.5">
                {it.ev?.task ? <Tick on={!!it.ev.done} onClick={() => toggle(it.ev!)} label={`Mark ${it.title} done`} /> : <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: TONE[it.tone].ink }} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-[var(--dl-ink)]" style={{ textDecoration: it.ev?.done ? "line-through" : undefined }}>
                    {it.title}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[12px] text-[var(--dl-ink-3)]">
                    {it.start != null ? `${fmt(it.start)}${it.end != null ? `–${fmt(it.end)}` : ""}` : "All day"}
                    {it.where && (
                      <>
                        {" · "}
                        <MapPin className="h-3 w-3" /> {it.where}
                      </>
                    )}
                    {it.ev?.weekly && " · weekly"}
                    {it.source !== "event" && ` · from ${it.source === "bill" ? "Money" : it.source === "birthday" ? "Family" : "Plans"}`}
                  </p>
                </div>
                {it.ev && <RemoveBtn onClick={() => remove(it.ev!)} label={`Delete ${it.title}`} />}
              </div>
            ))}
          </div>

          <form onSubmit={add} className="mt-5 space-y-2 border-t border-[var(--dl-line)] pt-4">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">Add to this day</p>
            <input className="dl-input h-10 w-full" placeholder="What's happening?" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Event title" />
            <div className="flex gap-2">
              <input type="time" className="dl-input h-10 min-w-0 flex-1" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Start time" />
              <input type="time" className="dl-input h-10 min-w-0 flex-1" value={endTime} onChange={(e) => setEndTime(e.target.value)} aria-label="End time" />
            </div>
            <div className="flex items-center gap-2">
              <Select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="min-w-0 flex-1" aria-label="Kind">
                {KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </Select>
              <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--dl-ink-2)]">
                <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} /> Weekly
              </label>
            </div>
            <button type="submit" className="dl-btn dl-btn-primary h-10 w-full" disabled={!title.trim()}>
              Add event
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
