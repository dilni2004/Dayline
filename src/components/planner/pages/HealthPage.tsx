"use client";

import { Droplet, Dumbbell, Footprints, Minus, MoonStar, Plus, Salad } from "lucide-react";
import { Meter, Metric, Panel, PanelHead } from "../ui";
import { fmt, TONE } from "../store";
import { healthStore, sleepHours, type HealthState } from "../data/health";
import { AddRow, Bars, DAY_NAMES, mondayIndex, PageTitle, RemoveBtn, Tick, uid } from "./common";

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export default function HealthPage() {
  const s = healthStore.use();
  if (!s) return null;
  const set = (fn: (h: HealthState) => HealthState) => healthStore.update(fn);
  const today = mondayIndex(new Date());
  const sets = s.workout.exercises.reduce((n, e) => n + e.sets, 0);
  const setsDone = s.workout.exercises.reduce((n, e) => n + Math.min(e.done, e.sets), 0);
  const hours = sleepHours(s.sleep.bed, s.sleep.wake);
  const now = new Date();
  const sip = (n: number) => set((h) => ({ ...h, water: { ...h.water, glasses: Math.max(0, h.water.glasses + n), last: n > 0 ? now.getHours() * 60 + now.getMinutes() : h.water.last } }));
  const setSteps = (n: number) =>
    set((h) => {
      const v = Math.max(0, n);
      const week = [...h.steps.week];
      week[today] = v;
      return { ...h, steps: { ...h.steps, today: v, week } };
    });
  const groceries = Array.from(new Set(s.meals.filter((m) => m.on).flatMap((m) => m.items)));

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Health" title="Look after yourself" sub="Water, movement, sleep and food, all in one place." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Water" value={`${s.water.glasses}/${s.water.goal}`} sub="glasses today" tone="sky" pct={s.water.glasses / s.water.goal} />
        <Metric label="Steps" value={s.steps.today.toLocaleString()} sub={`goal ${s.steps.goal.toLocaleString()}`} tone="green" pct={s.steps.today / s.steps.goal} />
        <Metric label="Sleep" value={`${hours}h`} sub={`${fmt(s.sleep.bed)} → ${fmt(s.sleep.wake)}`} tone="violet" pct={hours / 8} />
        <Metric label="Workout" value={`${setsDone}/${sets}`} sub="sets done" tone="coral" pct={setsDone / Math.max(1, sets)} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead icon={Droplet} tone="sky" title="Water" sub={`Last glass at ${fmt(s.water.last)}`} />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: Math.max(s.water.goal, s.water.glasses) }, (_, i) => (
              <button
                key={i}
                onClick={() => sip(i < s.water.glasses ? -(s.water.glasses - i) : i + 1 - s.water.glasses)}
                aria-label={`${i + 1} glasses`}
                className="flex h-14 w-10 items-end justify-center overflow-hidden rounded-b-[12px] rounded-t-[4px] border-2 transition-colors"
                style={{ borderColor: TONE.sky.ink }}
              >
                <span className="w-full transition-all duration-500" style={{ height: i < s.water.glasses ? "85%" : "0%", background: TONE.sky.ink, opacity: 0.75 }} />
              </button>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-2 pt-5">
            <button className="dl-btn dl-btn-ghost h-10 w-10 p-0" onClick={() => sip(-1)} aria-label="Remove a glass">
              <Minus className="h-4 w-4" />
            </button>
            <button className="dl-btn dl-btn-primary h-10 flex-1" onClick={() => sip(1)}>
              <Plus className="h-4 w-4" /> Drink a glass
            </button>
            <label className="flex items-center gap-1.5 text-[12px] text-[var(--dl-ink-3)]">
              Goal
              <input type="number" min={1} max={20} className="dl-input h-10 w-16" value={s.water.goal} onChange={(e) => set((h) => ({ ...h, water: { ...h.water, goal: Math.max(1, Number(e.target.value) || 1) } }))} aria-label="Daily water goal" />
            </label>
          </div>
        </Panel>

        <Panel>
          <PanelHead
            icon={Dumbbell}
            tone="coral"
            title={s.workout.name}
            sub="Tap an exercise to log a set"
            right={
              <button className="text-[12px] font-semibold text-[var(--dl-ink-3)] hover:text-[var(--dl-coral)]" onClick={() => set((h) => ({ ...h, workout: { ...h.workout, exercises: h.workout.exercises.map((e) => ({ ...e, done: 0 })) } }))}>
                Reset
              </button>
            }
          />
          <div className="space-y-2">
            {s.workout.exercises.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2.5">
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  onClick={() => set((h) => ({ ...h, workout: { ...h.workout, exercises: h.workout.exercises.map((x) => (x.id === e.id ? { ...x, done: x.done >= x.sets ? 0 : x.done + 1 } : x)) } }))}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold" style={{ textDecoration: e.done >= e.sets ? "line-through" : undefined }}>
                      {e.name}
                    </p>
                    <p className="truncate text-[12px] text-[var(--dl-ink-3)]">
                      {e.sets} × {e.reps}
                    </p>
                  </div>
                  <span className="flex gap-1">
                    {Array.from({ length: e.sets }, (_, i) => (
                      <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: i < e.done ? TONE.coral.ink : "var(--dl-track)" }} />
                    ))}
                  </span>
                </button>
                <RemoveBtn onClick={() => set((h) => ({ ...h, workout: { ...h.workout, exercises: h.workout.exercises.filter((x) => x.id !== e.id) } }))} label={`Remove ${e.name}`} />
              </div>
            ))}
          </div>
          <AddRow className="mt-auto pt-4" placeholder="Add an exercise, like “Lunges”" onAdd={(name) => set((h) => ({ ...h, workout: { ...h.workout, exercises: [...h.workout.exercises, { id: uid(), name, sets: 3, reps: "10 reps", done: 0, muscles: [] }] } }))} />
        </Panel>

        <Panel>
          <PanelHead icon={Footprints} tone="green" title="Steps" sub={`${Math.max(0, s.steps.goal - s.steps.today).toLocaleString()} to go today`} />
          <Bars values={s.steps.week} labels={DAY_NAMES} tone="green" highlight={today} height={100} format={(n) => (n ? `${(n / 1000).toFixed(1)}k` : "")} />
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            {[500, 1000, 2500].map((n) => (
              <button key={n} className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3" onClick={() => setSteps(s.steps.today + n)}>
                +{n.toLocaleString()}
              </button>
            ))}
            <input type="number" min={0} className="dl-input h-9 w-28" value={s.steps.today} onChange={(e) => setSteps(Number(e.target.value) || 0)} aria-label="Steps today" />
          </div>
          <Meter pct={s.steps.today / s.steps.goal} tone="green" className="mt-3" />
        </Panel>

        <Panel>
          <PanelHead icon={MoonStar} tone="violet" title="Sleep" sub={`Last 7 nights · average ${(s.sleep.nights.reduce((a, b) => a + b, 0) / Math.max(1, s.sleep.nights.length)).toFixed(1)}h`} />
          <Bars values={s.sleep.nights} labels={s.sleep.nights.map((_, i) => (i === s.sleep.nights.length - 1 ? "Last" : `-${s.sleep.nights.length - 1 - i}`))} tone="violet" highlight={s.sleep.nights.length - 1} height={100} format={(n) => n.toFixed(1)} />
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
            <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--dl-ink-2)]">
              Bed <input type="time" className="dl-input h-9" value={fmt(s.sleep.bed)} onChange={(e) => e.target.value && set((h) => ({ ...h, sleep: { ...h.sleep, bed: toMin(e.target.value) } }))} />
            </label>
            <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--dl-ink-2)]">
              Wake <input type="time" className="dl-input h-9" value={fmt(s.sleep.wake)} onChange={(e) => e.target.value && set((h) => ({ ...h, sleep: { ...h.sleep, wake: toMin(e.target.value) } }))} />
            </label>
            <button
              className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3"
              onClick={() => set((h) => ({ ...h, sleep: { ...h.sleep, nights: [...h.sleep.nights.slice(1), sleepHours(h.sleep.bed, h.sleep.wake)] } }))}
            >
              Log last night
            </button>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHead icon={Salad} tone="green" title="Meal plan" sub="Meals you switch on fill the family shopping list" />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {s.meals
              .slice()
              .sort((a, b) => a.day - b.day)
              .map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2.5" style={{ opacity: m.on ? 1 : 0.55 }}>
                  <span className="w-9 text-[11px] font-bold tracking-[0.08em] text-[var(--dl-ink-3)] uppercase">{DAY_NAMES[m.day]}</span>
                  <div className="min-w-0 flex-1">
                    <input
                      className="w-full truncate bg-transparent text-[13.5px] font-semibold outline-none"
                      value={m.name}
                      onChange={(e) => set((h) => ({ ...h, meals: h.meals.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)) }))}
                      aria-label={`Meal for ${DAY_NAMES[m.day]}`}
                    />
                    <input
                      className="w-full truncate bg-transparent text-[12px] text-[var(--dl-ink-3)] outline-none"
                      value={m.items.join(", ")}
                      onChange={(e) => set((h) => ({ ...h, meals: h.meals.map((x) => (x.id === m.id ? { ...x, items: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) } : x)) }))}
                      aria-label={`Ingredients for ${m.name}`}
                    />
                  </div>
                  <Tick on={m.on} onClick={() => set((h) => ({ ...h, meals: h.meals.map((x) => (x.id === m.id ? { ...x, on: !x.on } : x)) }))} label={`Include ${m.name} this week`} />
                </div>
              ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">Shopping for the plan</p>
            <div className="space-y-1.5">
              {groceries.map((g) => {
                const on = s.bought.includes(g);
                return (
                  <div key={g} className="flex items-center gap-2.5">
                    <Tick on={on} onClick={() => set((h) => ({ ...h, bought: on ? h.bought.filter((x) => x !== g) : [...h.bought, g] }))} label={`Bought ${g}`} />
                    <span className="text-[13px]" style={{ textDecoration: on ? "line-through" : undefined, opacity: on ? 0.6 : 1 }}>
                      {g}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}
