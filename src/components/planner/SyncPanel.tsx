"use client";

import { useState } from "react";
import { Cloud, CloudOff, LogOut, RefreshCw } from "lucide-react";
import { signIn, signOut, syncEnabled, syncNow, useSync, verifyCode } from "./sync";

const STATE_LABEL = { off: "Off", "signed-out": "Not signed in", syncing: "Syncing…", synced: "Up to date", offline: "Offline, will sync later", error: "Couldn't sync" } as const;

/** Sign in to sync between devices. Sits at the top of the Your data sheet. */
export default function SyncPanel() {
  const st = useSync();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  if (!syncEnabled) {
    return (
      <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[var(--dl-surface-2)] p-4">
        <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dl-ink-3)]" />
        <p className="text-[12.5px] text-[var(--dl-ink-3)]">Sync between devices isn&apos;t switched on for this copy of Dayline yet. Until then, use a backup file to move your data.</p>
      </div>
    );
  }

  if (st.email) {
    return (
      <div className="mt-5 rounded-2xl bg-[var(--dl-primary-soft)] p-4">
        <p className="flex items-center gap-2 text-[14px] font-bold">
          <Cloud className="h-4 w-4" /> Syncing as {st.email}
        </p>
        <p className="mt-1 text-[12.5px] text-[var(--dl-ink-2)]">
          {STATE_LABEL[st.state]}
          {st.at && st.state === "synced" ? ` · last saved ${new Date(st.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}
          {st.error ? ` · ${st.error}` : ""}
        </p>
        <div className="mt-3 flex gap-2">
          <button className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3" disabled={busy} onClick={() => run(syncNow)}>
            <RefreshCw className="h-3.5 w-3.5" /> Sync now
          </button>
          <button className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3" disabled={busy} onClick={() => run(signOut)}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl bg-[var(--dl-primary-soft)] p-4">
      <p className="flex items-center gap-2 text-[14px] font-bold">
        <Cloud className="h-4 w-4" /> Sync between devices
      </p>
      <p className="mt-1 text-[12.5px] text-[var(--dl-ink-2)]">Sign in with your email. Your phone and laptop will then share the same Dayline.</p>
      {!sent ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.trim()) return;
            void run(async () => {
              await signIn(email.trim());
              setSent(true);
            });
          }}
        >
          <input type="email" required className="dl-input h-10 min-w-0 flex-1" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" autoComplete="email" />
          <button type="submit" className="dl-btn dl-btn-primary h-10 px-4" disabled={busy || !email.trim()}>
            Send link
          </button>
        </form>
      ) : (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim()) return;
            void run(() => verifyCode(email.trim(), code.trim()));
          }}
        >
          <p className="text-[12.5px] font-semibold text-[var(--dl-ink)]">Check your email. Tap the link, or type the code from the email here.</p>
          <div className="flex gap-2">
            <input inputMode="numeric" className="dl-input h-10 min-w-0 flex-1" placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Code from the email" autoComplete="one-time-code" />
            <button type="submit" className="dl-btn dl-btn-primary h-10 px-4" disabled={busy || !code.trim()}>
              Sign in
            </button>
          </div>
          <button type="button" className="text-[12px] font-semibold text-[var(--dl-ink-3)]" onClick={() => setSent(false)}>
            Use a different email
          </button>
        </form>
      )}
      {err && <p className="mt-2 text-[12px] font-semibold text-[var(--dl-coral)]">{err}</p>}
    </div>
  );
}
