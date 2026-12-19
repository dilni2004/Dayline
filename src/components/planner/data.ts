"use client";

/**
 * Your data, as one thing: start fresh, bring the demo back, and save or
 * restore a backup file. Every page's store is listed in STORES (kv.ts);
 * the day itself lives in store.ts.
 */
import { getDay, resetDay, update as updateDay, type DayState } from "./store";
import { RESETTERS, STORES } from "./kv";
import { calendarStore } from "./data/calendar";
import { healthStore, SEED as HEALTH_SEED } from "./data/health";
import { CATS, moneyStore, type Cat } from "./data/money";
import { familyStore, SEED as FAMILY_SEED } from "./data/family";
import { journalStore } from "./data/journal";
import { libraryStore, SEED as LIBRARY_SEED } from "./data/library";
import { plansStore } from "./data/plans";
import { reviewStore } from "./data/review";

const DAY_KEY = "dayline_planner_v1";
const LAST_DAY_KEY = "dayline_last_day";
const BACKUP_VERSION = 1;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** A clean slate: your habits stay as ideas, everything else is empty. */
export function startFresh(name: string) {
  const day: DayState = {
    v: 1,
    name: name.trim() || "Friend",
    blocks: [],
    tasks: [],
    habits: getDay().habits.map((h) => ({ ...h, week: h.week.map(() => false), streak: 0 })),
    notes: [],
    mood: null,
    focus: { done: 0, goal: 4, length: 25 },
  };
  updateDay(() => day);

  calendarStore.update(() => ({ events: [] }));
  healthStore.update(() => ({
    ...HEALTH_SEED,
    water: { glasses: 0, goal: 8, last: 0 },
    workout: { name: "Today's workout", exercises: [] },
    trainedThisWeek: {},
    steps: { today: 0, goal: 8000, week: [0, 0, 0, 0, 0, 0, 0] },
    sleep: { bed: 23 * 60, wake: 7 * 60, nights: [0, 0, 0, 0, 0, 0, 0] },
    plate: { veg: 0, protein: 0, grains: 0, fruit: 0 },
    meals: HEALTH_SEED.meals.map((m) => ({ ...m, name: "", items: [], on: false })),
    bought: [],
  }));
  const zero = Object.fromEntries(Object.keys(CATS).map((c) => [c, 0])) as Record<Cat, number>;
  moneyStore.update((m) => ({
    ...m,
    jars: [],
    spends: [],
    bills: [],
    months: [{ m: new Date().toLocaleDateString("en-GB", { month: "short" }), spent: 0 }],
    monthBase: zero,
  }));
  familyStore.update(() => ({ ...FAMILY_SEED, people: [], rota: [], birthdays: [], friends: [], plants: [], chores: [], groceries: [], week: {} }));
  journalStore.update((j) => ({ ...j, days: {}, entries: [], focusWeek: [0, 0, 0, 0, 0, 0, 0] }));
  libraryStore.update(() => ({
    ...LIBRARY_SEED,
    books: [],
    currentId: null,
    queue: [],
    readBefore: 0,
    pagesLog: Array(14).fill(0),
    heat: Array(84).fill(0),
    learn: { ...LIBRARY_SEED.learn, lesson: 1, streak: 0, week: Array(7).fill(false), doneToday: false, xp: 0, idx: 0 },
  }));
  plansStore.update(() => ({ goals: [], trips: [], week: [], monthly: Array(12).fill(0) }));
  reviewStore.update(() => ({ reviews: [] }));
  try {
    localStorage.setItem(LAST_DAY_KEY, today());
  } catch {
    /* ignore */
  }
}

/** Bring back the sample family and their week. */
export function loadDemo() {
  resetDay();
  RESETTERS.forEach((r) => r());
  try {
    localStorage.setItem(LAST_DAY_KEY, today());
  } catch {
    /* ignore */
  }
}

/** Everything, as one JSON object. */
export function snapshot() {
  const stores: Record<string, unknown> = { [DAY_KEY]: getDay() };
  for (const s of STORES) stores[s.key] = s.get();
  return { app: "dayline", version: BACKUP_VERSION, savedAt: new Date().toISOString(), lastDay: today(), stores };
}

/** Replace everything with a snapshot (from a backup file or the cloud). */
export function restore(data: unknown) {
  const d = data as ReturnType<typeof snapshot>;
  if (!d || d.app !== "dayline" || typeof d.stores !== "object") throw new Error("That file isn't a Dayline backup.");
  const day = d.stores[DAY_KEY] as DayState | undefined;
  if (day && day.v === 1) updateDay(() => day);
  for (const s of STORES) if (d.stores[s.key] != null) s.replace(d.stores[s.key]);
  try {
    localStorage.setItem(LAST_DAY_KEY, d.lastDay ?? today());
  } catch {
    /* ignore */
  }
}

export function downloadBackup() {
  const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dayline-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function restoreFromFile(file: File) {
  restore(JSON.parse(await file.text()));
}
