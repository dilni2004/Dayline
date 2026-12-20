"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Eraser, Sparkles, Upload, X } from "lucide-react";
import { downloadBackup, loadDemo, restoreFromFile, startFresh } from "./data";
import { useDay } from "./store";

/** Your data: start fresh, demo data, backup and restore. */
export default function DataSheet({ open, onClose, extra }: { open: boolean; onClose: () => void; extra?: React.ReactNode }) {
  const s = useDay();
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState<"fresh" | "demo" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const done = (m: string) => {
    setMsg(m);
    setConfirm(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-label="Your data"
            className="dl-card relative w-full max-w-[460px] p-6"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--dl-surface-2)]">
              <X className="h-4 w-4" />
            </button>
            <p className="dl-display text-[30px] leading-none">Your data</p>
            <p className="mt-1.5 text-[13px] text-[var(--dl-ink-2)]">Everything is saved in this browser. Keep a backup, or sign in to sync it.</p>

            {extra}

            <div className="mt-5 space-y-3">
              <div className="rounded-2xl bg-[var(--dl-surface-2)] p-4">
                <p className="flex items-center gap-2 text-[14px] font-bold">
                  <Eraser className="h-4 w-4" /> Start fresh
                </p>
                <p className="mt-1 text-[12.5px] text-[var(--dl-ink-3)]">Clears the sample data on every page so you can fill in your own life. Your habit list stays.</p>
                <div className="mt-3 flex gap-2">
                  <input className="dl-input h-10 min-w-0 flex-1" placeholder="Your first name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your first name" />
                  {confirm === "fresh" ? (
                    <button className="dl-btn dl-btn-primary h-10 px-4" onClick={() => (startFresh(name || s?.name || ""), done("All clear. It's yours now."))}>
                      Yes, clear it
                    </button>
                  ) : (
                    <button className="dl-btn dl-btn-ghost h-10 px-4" onClick={() => setConfirm("fresh")}>
                      Start fresh
                    </button>
                  )}
                </div>
                {confirm === "fresh" && <p className="mt-2 text-[12px] font-semibold text-[var(--dl-coral)]">This replaces everything on every page. Download a backup first if you want to keep it.</p>}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button className="dl-btn dl-btn-ghost h-11" onClick={() => (downloadBackup(), done("Backup downloaded."))}>
                  <Download className="h-4 w-4" /> Download backup
                </button>
                <button className="dl-btn dl-btn-ghost h-11" onClick={() => file.current?.click()}>
                  <Upload className="h-4 w-4" /> Restore backup
                </button>
              </div>
              <input
                ref={file}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    await restoreFromFile(f);
                    done("Backup restored.");
                  } catch (err) {
                    setMsg(err instanceof Error ? err.message : "Couldn't read that file.");
                  }
                }}
              />

              {confirm === "demo" ? (
                <button className="dl-btn dl-btn-ghost h-10 w-full text-[var(--dl-coral)]" onClick={() => (loadDemo(), done("Sample data is back."))}>
                  Replace my data with the sample data
                </button>
              ) : (
                <button className="flex w-full items-center justify-center gap-1.5 text-[12.5px] font-semibold text-[var(--dl-ink-3)] hover:text-[var(--dl-primary)]" onClick={() => setConfirm("demo")}>
                  <Sparkles className="h-3.5 w-3.5" /> Load the sample data
                </button>
              )}
            </div>

            {msg && <p className="mt-4 rounded-xl bg-[var(--dl-mint-soft)] px-3 py-2 text-[13px] font-semibold text-[var(--dl-mint)]">{msg}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
