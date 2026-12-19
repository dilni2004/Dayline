"use client";

import { Flag, LayoutGrid, Luggage, Mountain } from "lucide-react";
import { Meter, Panel, PanelHead } from "../ui";
import { TONE, type Tone } from "../store";
import { moneyStore } from "../data/money";
import { daysUntil, goalPct, plansStore, type Goal, type Trip } from "../data/plans";
import { AddRow, Bars, DAY_NAMES, mondayIndex, PageTitle, RemoveBtn, Tick, uid } from "./common";

const TONES: Tone[] = ["green", "violet", "sky", "coral", "blue", "sun", "pink"];
const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export default function PlansPage() {
  const s = plansStore.use();
  moneyStore.use(); // goal progress reads the savings jars
  if (!s) return null;

  const setGoal = (id: string, fn: (g: Goal) => Goal) => plansStore.update((st) => ({ ...st, goals: st.goals.map((g) => (g.id === id ? fn(g) : g)) }));
  const setTrip = (id: string, fn: (t: Trip) => Trip) => plansStore.update((st) => ({ ...st, trips: st.trips.map((t) => (t.id === id ? fn(t) : t)) }));
  const month = new Date().getMonth();
  const today = mondayIndex(new Date());
  const allMs = s.goals.flatMap((g) => g.milestones);

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Plans" title="Where you're heading" sub={`${s.goals.length} goals · ${allMs.filter((m) => m.done).length} of ${allMs.length} milestones done`} />

      {/* Goals as flags up a mountain */}
      <Panel>
        <PanelHead icon={Mountain} tone="green" title="This year's goals" sub="Each flag climbs as you tick its milestones" />
        <div className="relative mb-6 h-[180px] overflow-hidden rounded-2xl" style={{ background: "linear-gradient(180deg, var(--dl-soft-sky), var(--dl-surface-2))" }}>
          <svg viewBox="0 0 400 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M0 180 L120 70 L170 105 L230 20 L300 95 L340 70 L400 130 L400 180 Z" fill="var(--dl-soft-green)" />
            <path d="M230 20 L250 45 L238 42 L228 55 L218 40 L210 44 Z" fill="var(--dl-surface)" opacity="0.9" />
          </svg>
          {s.goals.map((g, i) => {
            const p = goalPct(g);
            const x = 8 + ((i + 0.5) / s.goals.length) * 84;
            return (
              <div key={g.id} className="absolute flex -translate-x-1/2 flex-col items-center transition-all duration-700" style={{ left: `${x}%`, bottom: `${8 + p * 70}%` }}>
                <span className="mb-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap text-white" style={{ background: TONE[g.tone].ink }}>
                  {g.short ?? g.name} · {Math.round(p * 100)}%
                </span>
                <Flag className="h-5 w-5" style={{ color: TONE[g.tone].ink }} fill="currentColor" />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          {s.goals.map((g) => (
            <div key={g.id} className="rounded-2xl bg-[var(--dl-surface-2)] p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-[var(--dl-ink)]">{g.name}</p>
                  <p className="truncate text-[12.5px] text-[var(--dl-ink-3)]">{g.why}</p>
                </div>
                <span className="text-[13px] font-bold tabular-nums" style={{ color: TONE[g.tone].ink }}>
                  {Math.round(goalPct(g) * 100)}%
                </span>
                <RemoveBtn onClick={() => plansStore.update((st) => ({ ...st, goals: st.goals.filter((x) => x.id !== g.id) }))} label={`Delete goal ${g.name}`} />
              </div>
              <Meter pct={goalPct(g)} tone={g.tone} className="my-3" />
              <div className="space-y-1.5">
                {g.milestones.map((m) => {
                  const auto = !!g.jar && /Reach \d+%/.test(m.title);
                  return (
                    <div key={m.id} className="flex items-center gap-2.5">
                      <Tick
                        on={m.done}
                        onClick={() => {
                          if (auto) return;
                          setGoal(g.id, (x) => ({ ...x, milestones: x.milestones.map((y) => (y.id === m.id ? { ...y, done: !y.done } : y)) }));
                          plansStore.update((st) => {
                            const monthly = [...st.monthly];
                            monthly[month] = Math.max(0, monthly[month] + (m.done ? -1 : 1));
                            return { ...st, monthly };
                          });
                        }}
                        label={`Mark ${m.title} done`}
                      />
                      <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--dl-ink)]" style={{ textDecoration: m.done ? "line-through" : undefined, opacity: m.done ? 0.6 : 1 }}>
                        {m.title}
                      </span>
                      {auto && <span className="dl-chip dl-chip-sky">from Money</span>}
                    </div>
                  );
                })}
              </div>
              <AddRow className="mt-3" placeholder="Add a milestone" onAdd={(t) => setGoal(g.id, (x) => ({ ...x, milestones: [...x.milestones, { id: uid(), title: t, done: false }] }))} />
            </div>
          ))}
        </div>
        <AddRow
          className="mt-4"
          placeholder="Add a new goal, like “Learn to swim”"
          onAdd={(t) => plansStore.update((st) => ({ ...st, goals: [...st.goals, { id: uid(), name: t, short: t.split(" ").slice(0, 2).join(" "), tone: TONES[st.goals.length % TONES.length], why: "Why it matters to you", milestones: [] }] }))}
        />
      </Panel>

      {/* Trips on postcards */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
        {[...s.trips]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((t) => {
            const days = daysUntil(t.date);
            const done = t.list.filter((x) => x.done).length;
            return (
              <Panel key={t.id} pad={false} className="overflow-hidden">
                <div className="relative flex h-[120px] items-end p-4 text-white" style={{ background: TONE[t.tone].bg }}>
                  <Luggage className="absolute top-4 right-4 h-6 w-6 opacity-70" />
                  <div className="min-w-0">
                    <p className="dl-display truncate text-[26px] leading-none">{t.name}</p>
                    <p className="mt-1 truncate text-[12.5px] opacity-90">
                      {t.place} · {new Date(t.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <span className="absolute top-4 left-4 rounded-full bg-white/25 px-2.5 py-1 text-[11.5px] font-bold backdrop-blur">{days > 0 ? `in ${days} days` : days === 0 ? "today" : "done"}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="mb-2 text-[12px] font-semibold text-[var(--dl-ink-3)]">
                    Packing and to-dos · {done}/{t.list.length}
                  </p>
                  <div className="space-y-1.5">
                    {t.list.map((x) => (
                      <div key={x.id} className="flex items-center gap-2.5">
                        <Tick on={x.done} onClick={() => setTrip(t.id, (tr) => ({ ...tr, list: tr.list.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) }))} label={`Mark ${x.text} done`} />
                        <span className="min-w-0 flex-1 truncate text-[13px]" style={{ textDecoration: x.done ? "line-through" : undefined, opacity: x.done ? 0.6 : 1 }}>
                          {x.text}
                        </span>
                        <RemoveBtn onClick={() => setTrip(t.id, (tr) => ({ ...tr, list: tr.list.filter((y) => y.id !== x.id) }))} label={`Remove ${x.text}`} />
                      </div>
                    ))}
                  </div>
                  <AddRow className="mt-auto pt-3" placeholder="Add to the list" onAdd={(text) => setTrip(t.id, (tr) => ({ ...tr, list: [...tr.list, { id: uid(), text, done: false }] }))} />
                  <button className="mt-2 self-start text-[12px] font-semibold text-[var(--dl-ink-3)] hover:text-[var(--dl-coral)]" onClick={() => plansStore.update((st) => ({ ...st, trips: st.trips.filter((x) => x.id !== t.id) }))}>
                    Remove trip
                  </button>
                </div>
              </Panel>
            );
          })}
      </div>
      <NewTrip />

      {/* Week board + milestones chart */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHead icon={LayoutGrid} tone="blue" title="This week" sub="A loose plan, day by day" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {DAY_NAMES.map((d, i) => (
              <div key={d} className="flex min-h-[140px] flex-col gap-1.5 rounded-xl p-2" style={{ background: i === today ? "var(--dl-primary-soft)" : "var(--dl-surface-2)" }}>
                <p className="text-[11px] font-bold tracking-[0.1em] uppercase" style={{ color: i === today ? "var(--dl-primary)" : "var(--dl-ink-3)" }}>
                  {d}
                </p>
                {s.week
                  .filter((w) => w.day === i)
                  .map((w) => (
                    <button
                      key={w.id}
                      title="Click to remove"
                      onClick={() => plansStore.update((st) => ({ ...st, week: st.week.filter((x) => x.id !== w.id) }))}
                      className="truncate rounded-lg px-2 py-1 text-left text-[11.5px] font-semibold"
                      style={{ background: TONE[w.tone].soft, color: TONE[w.tone].ink }}
                    >
                      {w.title}
                    </button>
                  ))}
                <WeekAdd day={i} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <PanelHead icon={Flag} tone="violet" title="Milestones" sub="Ticked per month this year" />
          <div className="mt-auto">
            <Bars values={s.monthly} labels={MONTHS} tone="violet" highlight={month} height={110} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function WeekAdd({ day }: { day: number }) {
  return (
    <form
      className="mt-auto"
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem("t") as HTMLInputElement;
        const t = input.value.trim();
        if (!t) return;
        plansStore.update((st) => ({ ...st, week: [...st.week, { id: uid(), title: t, day, tone: TONES[(st.week.length + day) % TONES.length] }] }));
        input.value = "";
      }}
    >
      <input name="t" className="w-full rounded-lg bg-transparent px-1.5 py-1 text-[11.5px] outline-none placeholder:text-[var(--dl-ink-3)] focus:bg-[var(--dl-surface)]" placeholder="+ add" aria-label={`Add to ${DAY_NAMES[day]}`} />
    </form>
  );
}

function NewTrip() {
  return (
    <form
      className="dl-card flex flex-wrap items-center gap-2 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
        const name = get("name");
        const date = get("date");
        if (!name || !date) return;
        plansStore.update((st) => ({ ...st, trips: [...st.trips, { id: uid(), name, date, place: get("place") || "Somewhere nice", scene: "city", tone: TONES[st.trips.length % TONES.length], list: [] }] }));
        f.reset();
      }}
    >
      <Luggage className="h-4 w-4 text-[var(--dl-ink-3)]" />
      <input name="name" className="dl-input h-10 min-w-[140px] flex-1" placeholder="New trip or event" aria-label="Trip name" />
      <input name="place" className="dl-input h-10 min-w-[120px] flex-1" placeholder="Where" aria-label="Where" />
      <input name="date" type="date" className="dl-input h-10" aria-label="Date" />
      <button type="submit" className="dl-btn dl-btn-primary h-10 px-4">
        Add trip
      </button>
    </form>
  );
}
