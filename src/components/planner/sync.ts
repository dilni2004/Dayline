"use client";

/**
 * Sign-in and sync between devices, through Supabase.
 *
 * Everything still lives in localStorage, so the app works offline and with
 * no account. When you sign in, the whole planner is saved as one row in the
 * `dayline_state` table (see supabase/schema.sql) and every change is pushed
 * a couple of seconds later. Opening the app, or coming back to it, pulls the
 * cloud copy if another device saved something newer.
 *
 * Turned on by NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
import { useSyncExternalStore } from "react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { STORES } from "./kv";
import { subscribeDay } from "./store";
import { restore, snapshot } from "./data";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY_ = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TABLE = "dayline_state";
const SYNCED_AT = "dayline_synced_at"; // updated_at of the cloud copy we last matched
const DIRTY = "dayline_dirty"; // local changes not pushed yet

export const syncEnabled = !!(URL_ && KEY_);

let client: SupabaseClient | null = null;
function sb() {
  if (!syncEnabled || typeof window === "undefined") return null;
  client ??= createClient(URL_!, KEY_!, { auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

// ── Status, for the UI ───────────────────────────────────────────────────

export type SyncStatus = { email: string | null; state: "off" | "signed-out" | "syncing" | "synced" | "offline" | "error"; at: string | null; error?: string };
let status: SyncStatus = { email: null, state: syncEnabled ? "signed-out" : "off", at: null };
const listeners = new Set<() => void>();
const setStatus = (p: Partial<SyncStatus>) => {
  status = { ...status, ...p };
  listeners.forEach((l) => l());
};
export function useSync() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

// ── Local bookkeeping ────────────────────────────────────────────────────

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
};

let session: Session | null = null;
let applying = false; // true while a cloud copy is being written into the stores
let timer: ReturnType<typeof setTimeout> | null = null;

async function push() {
  const c = sb();
  if (!c || !session) return;
  if (!navigator.onLine) return setStatus({ state: "offline" });
  setStatus({ state: "syncing" });
  const updated_at = new Date().toISOString();
  const { error } = await c.from(TABLE).upsert({ user_id: session.user.id, data: snapshot(), updated_at });
  if (error) return setStatus({ state: "error", error: error.message });
  ls.set(SYNCED_AT, updated_at);
  ls.set(DIRTY, null);
  setStatus({ state: "synced", at: updated_at, error: undefined });
}

/** Pull the cloud copy if it's newer than what we last matched; push if we have unsent changes. */
async function reconcile() {
  const c = sb();
  if (!c || !session) return;
  if (!navigator.onLine) return setStatus({ state: "offline" });
  setStatus({ state: "syncing" });
  const { data, error } = await c.from(TABLE).select("data, updated_at").eq("user_id", session.user.id).maybeSingle();
  if (error) return setStatus({ state: "error", error: error.message });
  const last = ls.get(SYNCED_AT);
  const dirty = ls.get(DIRTY) === "1";

  if (!data) return push(); // first device: upload what's here
  const cloudNewer = !last || new Date(data.updated_at) > new Date(last);
  if (cloudNewer && !(dirty && last)) {
    // Another device saved since we last synced (or this device never has): take the cloud copy.
    applying = true;
    try {
      restore(data.data);
    } finally {
      applying = false;
    }
    ls.set(SYNCED_AT, data.updated_at);
    ls.set(DIRTY, null);
    return setStatus({ state: "synced", at: data.updated_at, error: undefined });
  }
  if (dirty) return push(); // our edits are newer: last write wins
  setStatus({ state: "synced", at: data.updated_at, error: undefined });
}

function onLocalChange() {
  if (applying) return;
  ls.set(DIRTY, "1");
  if (!session) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(push, 2000);
}

// ── Public API ───────────────────────────────────────────────────────────

let started = false;
/** Call once on the client, after the stores have loaded. */
export function startSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  const c = sb();
  if (!c) return;

  STORES.forEach((s) => s.get()); // make sure every store has loaded before we listen
  subscribeDay(onLocalChange);
  STORES.forEach((s) => s.subscribe(onLocalChange));

  c.auth.onAuthStateChange((_event, next) => {
    const wasOut = !session;
    session = next;
    if (!next) return setStatus({ email: null, state: "signed-out" });
    setStatus({ email: next.user.email ?? null });
    if (wasOut) void reconcile();
  });

  const again = () => {
    if (document.visibilityState === "visible") void reconcile();
  };
  document.addEventListener("visibilitychange", again);
  window.addEventListener("online", () => void reconcile());
}

export async function signIn(email: string) {
  const c = sb();
  if (!c) throw new Error("Sync isn't set up yet.");
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  const c = sb();
  if (!c) throw new Error("Sync isn't set up yet.");
  const { error } = await c.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}

export async function signOut() {
  const c = sb();
  if (!c) return;
  await c.auth.signOut();
  ls.set(SYNCED_AT, null);
}

export const syncNow = () => reconcile();
