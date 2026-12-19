"use client";

/**
 * Turns yesterday into today. The first time Dayline opens on a new date it:
 *   - drops finished tasks and yesterday's timeline, keeps unfinished tasks
 *   - resets mood, focus sessions, water, steps, the workout and the plate
 *   - breaks streaks for habits (and language practice) that were missed
 *   - clears the habit week, the step week and the practice week on Mondays
 *   - moves today's spending into this month, and starts a new month
 *   - shifts the pages charts, and ages plants and friends by the days gone
 * It runs on load and again when you come back to a tab left open overnight.
 */
import { getDay, update as updateDay } from "./store";
import { healthStore } from "./data/health";
import { CATS, moneyStore, MONTH_BASE, type Cat } from "./data/money";
import { libraryStore } from "./data/library";
import { familyStore } from "./data/family";
import { journalStore } from "./data/journal";

const KEY = "dayline_last_day";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (s: string) => new Date(s + "T00:00:00");
const monIdx = (d: Date) => (d.getDay() + 6) % 7;
const mondayOf = (d: Date) => {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - monIdx(m));
  return iso(m);
};
const shift = (arr: number[], n: number) => [...arr, ...Array(n).fill(0)].slice(-arr.length);

export function rollover(now = new Date()) {
  if (typeof window === "undefined") return;
  const today = iso(now);
  let last: string | null = null;
  try {
    last = localStorage.getItem(KEY);
    localStorage.setItem(KEY, today);
  } catch {
    return;
  }
  if (!last || last >= today) return;

  const lastDate = fromIso(last);
  const gap = Math.round((fromIso(today).getTime() - lastDate.getTime()) / 86_400_000);
  const newWeek = mondayOf(lastDate) !== mondayOf(now);
  const newMonth = last.slice(0, 7) !== today.slice(0, 7);
  const lastIdx = monIdx(lastDate);
  const todayIdx = monIdx(now);

  // Yesterday's focus sessions go into the week's focus chart
  const focusDone = getDay().focus.done;
  journalStore.update((j) => {
    const focusWeek = newWeek ? j.focusWeek.map(() => 0) : [...j.focusWeek];
    if (!newWeek) focusWeek[lastIdx] = focusDone;
    return { ...j, focusWeek };
  });

  // Today
  updateDay((s) => ({
    ...s,
    blocks: [],
    tasks: s.tasks.filter((t) => !t.done),
    mood: null,
    focus: { ...s.focus, done: 0 },
    habits: s.habits.map((h) => {
      const keptUp = gap === 1 && h.week[lastIdx];
      return { ...h, streak: keptUp ? h.streak : 0, week: newWeek ? h.week.map(() => false) : h.week };
    }),
  }));

  // Health
  healthStore.update((h) => {
    const week = newWeek ? h.steps.week.map(() => 0) : [...h.steps.week];
    week[todayIdx] = 0;
    return {
      ...h,
      water: { ...h.water, glasses: 0 },
      steps: { ...h.steps, today: 0, week },
      workout: { ...h.workout, exercises: h.workout.exercises.map((e) => ({ ...e, done: 0 })) },
      plate: { veg: 0, protein: 0, grains: 0, fruit: 0 },
      trainedThisWeek: newWeek ? {} : h.trainedThisWeek,
    };
  });

  // Money: yesterday's receipts join the month
  moneyStore.update((m) => {
    const base = { ...(m.monthBase ?? MONTH_BASE) };
    let spent = 0;
    for (const x of m.spends) {
      base[x.cat] = (base[x.cat] ?? 0) + x.amount;
      spent += x.amount;
    }
    let months = [...m.months];
    if (months.length) months[months.length - 1] = { ...months[months.length - 1], spent: Math.round(months[months.length - 1].spent + spent) };
    let monthBase: Record<Cat, number> = base;
    if (newMonth) {
      months = [...months, { m: now.toLocaleDateString("en-GB", { month: "short" }), spent: 0 }].slice(-6);
      monthBase = Object.fromEntries(Object.keys(CATS).map((c) => [c, 0])) as Record<Cat, number>;
    }
    return { ...m, spends: [], months, monthBase };
  });

  // Library
  libraryStore.update((l) => ({
    ...l,
    pagesLog: shift(l.pagesLog, gap),
    heat: shift(l.heat, gap),
    learn: {
      ...l.learn,
      doneToday: false,
      xp: 0,
      streak: gap === 1 && l.learn.doneToday ? l.learn.streak : 0,
      week: newWeek ? l.learn.week.map(() => false) : l.learn.week,
    },
  }));

  // Family
  familyStore.update((f) => ({
    ...f,
    plants: f.plants.map((p) => ({ ...p, since: p.since + gap })),
    friends: f.friends.map((x) => ({ ...x, last: x.last + gap })),
    week: newWeek ? {} : f.week,
  }));
}

let started = false;
/** Call once on the client, before startLinks(). */
export function startRollover() {
  if (started || typeof window === "undefined") return;
  started = true;
  rollover();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") rollover();
  });
  window.setInterval(() => rollover(), 60_000);
}
