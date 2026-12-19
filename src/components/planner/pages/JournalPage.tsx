"use client";

import { useState } from "react";
import { Grid3x3, Heart, LineChart, NotebookPen } from "lucide-react";
import { Panel, PanelHead } from "../ui";
import { iso, journalStore, journalSummary, MOOD_COLOR, MOOD_SOFT, MOOD_WORDS, type JournalState } from "../data/journal";
import { PageTitle, RemoveBtn, uid } from "./common";

const MOOD_FACE = ["😣", "😕", "😐", "🙂", "😄"];

export default function JournalPage() {
  const s = journalStore.use();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [tags, setTags] = useState("");
  const [query, setQuery] = useState("");
  if (!s) return null;
  const set = (fn: (j: JournalState) => JournalState) => journalStore.update(fn);

  const now = new Date();
  const key = iso(now);
  const todayLog = s.days[key] ?? { mood: 0, grat: [] };
  const grat = [0, 1, 2].map((i) => todayLog.grat[i] ?? "");
  const { streak } = journalSummary(s, now);

  const setToday = (patch: Partial<{ mood: number; grat: string[] }>) =>
    set((j) => {
      const cur = j.days[key] ?? { mood: 3, grat: [] };
      return { ...j, days: { ...j.days, [key]: { ...cur, ...patch } } };
    });

  // Last 30 days of mood
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (29 - i));
    return { d, mood: s.days[iso(d)]?.mood ?? 0 };
  });
  const logged = last30.filter((x) => x.mood);
  const avg = logged.length ? logged.reduce((n, x) => n + x.mood, 0) / logged.length : 0;

  // Year in pixels: columns are weeks, rows Mon..Sun
  const year = now.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const lead = (jan1.getDay() + 6) % 7;
  const daysInYear = (new Date(year + 1, 0, 1).getTime() - jan1.getTime()) / 86_400_000;
  const pixels = [...Array(lead).fill(null), ...Array.from({ length: daysInYear }, (_, i) => new Date(year, 0, 1 + i))];

  const entries = [...s.entries]
    .filter((e) => !query || (e.title + e.text + e.tags.join(" ")).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !title.trim()) return;
    set((j) => ({
      ...j,
      entries: [
        ...j.entries,
        {
          id: uid(),
          date: key,
          title: title.trim() || now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }),
          text: text.trim(),
          mood: j.days[key]?.mood || 3,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        },
      ],
    }));
    setTitle("");
    setText("");
    setTags("");
  };

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Journal" title="How today felt" sub={`${streak} day gratitude streak · ${s.entries.length} entries`} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead icon={Heart} tone="pink" title="Today" sub={now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} />
          <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">Mood</p>
          <div className="mb-5 flex gap-2">
            {MOOD_WORDS.map((w, i) => {
              const on = todayLog.mood === i + 1;
              return (
                <button
                  key={w}
                  onClick={() => setToday({ mood: i + 1 })}
                  className="flex flex-1 flex-col items-center gap-1 rounded-2xl py-2.5 transition-transform hover:scale-105"
                  style={{ background: on ? MOOD_SOFT[i] : "var(--dl-surface-2)", outline: on ? `2px solid ${MOOD_COLOR[i]}` : undefined }}
                  aria-pressed={on}
                >
                  <span className="text-[22px]">{MOOD_FACE[i]}</span>
                  <span className="text-[11px] font-semibold" style={{ color: on ? MOOD_COLOR[i] : "var(--dl-ink-3)" }}>
                    {w}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">Three good things</p>
          <div className="space-y-2">
            {grat.map((g, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-4 text-[13px] font-bold text-[var(--dl-ink-3)]">{i + 1}</span>
                <input
                  className="dl-input h-10 min-w-0 flex-1"
                  value={g}
                  placeholder={["Something that made you smile", "Someone you're glad of", "A small win"][i]}
                  onChange={(e) => {
                    const next = [...grat];
                    next[i] = e.target.value;
                    setToday({ grat: next });
                  }}
                  aria-label={`Good thing ${i + 1}`}
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={LineChart} tone="blue" title="Mood, last 30 days" sub={avg ? `Average ${avg.toFixed(1)} · ${MOOD_WORDS[Math.round(avg) - 1]}` : "Nothing logged yet"} />
          <div className="flex h-[150px] items-end gap-1">
            {last30.map((x, i) => (
              <div
                key={i}
                title={`${x.d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${x.mood ? MOOD_WORDS[x.mood - 1] : "no entry"}`}
                className="min-w-0 flex-1 rounded-t-[5px] transition-all duration-500"
                style={{ height: x.mood ? `${(x.mood / 5) * 100}%` : "4%", background: x.mood ? MOOD_COLOR[x.mood - 1] : "var(--dl-track)", opacity: i === 29 ? 1 : 0.8 }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-semibold text-[var(--dl-ink-3)]">
            <span>{last30[0].d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
            <span>Today</span>
          </div>
          <div className="mt-auto flex flex-wrap gap-3 pt-4">
            {MOOD_WORDS.map((w, i) => (
              <span key={w} className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--dl-ink-2)]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: MOOD_COLOR[i] }} /> {w}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHead icon={Grid3x3} tone="green" title={`${year} in pixels`} sub="One square per day, coloured by mood" />
        <div className="dl-hscroll overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridAutoColumns: "12px", width: "max-content" }}>
            {pixels.map((d, i) => {
              if (!d) return <span key={i} />;
              const m = s.days[iso(d)]?.mood ?? 0;
              const isToday = iso(d) === key;
              return (
                <span
                  key={i}
                  title={`${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}${m ? `: ${MOOD_WORDS[m - 1]}` : ""}`}
                  className="h-3 w-3 rounded-[3px]"
                  style={{ background: m ? MOOD_COLOR[m - 1] : "var(--dl-track)", outline: isToday ? "2px solid var(--dl-ink)" : undefined, opacity: d > now ? 0.4 : 1 }}
                />
              );
            })}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel>
          <PanelHead icon={NotebookPen} tone="violet" title="Write" sub="A few lines is plenty" />
          <form onSubmit={addEntry} className="flex flex-1 flex-col gap-2">
            <input className="dl-input h-10 w-full" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Entry title" />
            <textarea className="dl-input min-h-[160px] w-full flex-1" placeholder="What happened? What's on your mind?" value={text} onChange={(e) => setText(e.target.value)} aria-label="Entry text" />
            <input className="dl-input h-10 w-full" placeholder="Tags, comma separated" value={tags} onChange={(e) => setTags(e.target.value)} aria-label="Tags" />
            <button type="submit" className="dl-btn dl-btn-primary h-10" disabled={!text.trim() && !title.trim()}>
              Save entry
            </button>
          </form>
        </Panel>

        <Panel>
          <PanelHead icon={NotebookPen} tone="sun" title="Entries" sub={`${entries.length} shown`} right={<input className="dl-input h-9 w-36" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search entries" />} />
          <div className="dl-scroll max-h-[440px] space-y-2 overflow-y-auto pr-1">
            {entries.length === 0 && <p className="text-[13px] text-[var(--dl-ink-3)]">No entries yet.</p>}
            {entries.map((e) => (
              <article key={e.id} className="rounded-2xl bg-[var(--dl-surface-2)] p-3.5">
                <div className="flex items-start gap-2">
                  <span className="text-[18px]">{MOOD_FACE[Math.max(1, Math.min(5, e.mood)) - 1]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold">{e.title}</p>
                    <p className="text-[11.5px] text-[var(--dl-ink-3)]">{new Date(e.date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  <RemoveBtn onClick={() => set((j) => ({ ...j, entries: j.entries.filter((x) => x.id !== e.id) }))} label={`Delete ${e.title}`} />
                </div>
                {e.text && <p className="mt-2 text-[13.5px] leading-relaxed whitespace-pre-wrap text-[var(--dl-ink-2)]">{e.text}</p>}
                {e.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {e.tags.map((t) => (
                      <span key={t} className="dl-chip dl-chip-indigo">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
