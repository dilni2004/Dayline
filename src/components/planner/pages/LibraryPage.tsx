"use client";

import { useState } from "react";
import { BookMarked, BookOpen, Flame, Languages, Library as LibraryIcon, Star } from "lucide-react";
import { Meter, Metric, Panel, PanelHead, Select } from "../ui";
import { TONE, type Tone } from "../store";
import { bookById, booksRead, finishCurrent, hasCover, libraryStore, patchBook, readPages, setStatus, startReading, type Book, type BookStatus, type LibraryState, type Motif } from "../data/library";
import { Bars, PageTitle, RemoveBtn, uid } from "./common";

const COVER_BASE = "https://smartduke.studio/demo/dayline";
const TONES: Tone[] = ["blue", "coral", "green", "violet", "sky", "sun", "pink"];
const MOTIFS: Motif[] = ["lantern", "wave", "sun", "leaf", "moon", "mountain", "bird", "bread"];

function Cover({ b, className = "" }: { b: Book; className?: string }) {
  if (hasCover(b.id)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`${COVER_BASE}/covers/${b.id}.webp`} alt={b.title} className={`rounded-lg object-cover shadow-md ${className}`} />;
  }
  return (
    <div className={`flex flex-col justify-end rounded-lg p-2 text-white shadow-md ${className}`} style={{ background: TONE[b.tone].bg }}>
      <p className="dl-display line-clamp-3 text-[15px] leading-tight">{b.title}</p>
      <p className="mt-0.5 truncate text-[10px] opacity-80">{b.author}</p>
    </div>
  );
}

export default function LibraryPage() {
  const s = libraryStore.use();
  const [flip, setFlip] = useState(false);
  const [filter, setFilter] = useState<BookStatus | "all">("all");
  if (!s) return null;
  const set = (fn: (l: LibraryState) => LibraryState) => libraryStore.update(fn);
  const cur = bookById(s, s.currentId);
  const read = booksRead(s);
  const today = s.pagesLog[s.pagesLog.length - 1] ?? 0;
  const card = s.learn.cards[s.learn.idx % Math.max(1, s.learn.cards.length)];
  const shelf = s.books.filter((b) => filter === "all" || b.status === filter);
  const daysLeft = cur ? Math.ceil((cur.pages - cur.page) / Math.max(1, s.pace)) : 0;
  const heatMax = Math.max(1, ...s.heat);

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Library" title="Your reading life" sub={`${read} of ${s.goal} books this year · ${today} pages today`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Books this year" value={`${read}/${s.goal}`} tone="violet" pct={read / Math.max(1, s.goal)} />
        <Metric label="Pages today" value={today} sub="20 ticks the Read habit" tone="blue" pct={today / 20} />
        <Metric label="Average pace" value={`${s.pace}`} sub="pages a day" tone="green" />
        <Metric label={`${s.learn.name} streak`} value={`${s.learn.streak}d`} sub={s.learn.doneToday ? "done today" : "practise today"} tone="coral" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel>
          <PanelHead icon={BookOpen} tone="blue" title="Reading now" sub={cur ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} to finish at your pace` : "Pick a book from your pile"} />
          {cur ? (
            <div className="flex flex-col gap-5 sm:flex-row">
              <Cover b={cur} className="h-[200px] w-[136px] shrink-0 self-center sm:self-start" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="dl-display text-[28px] leading-tight">{cur.title}</p>
                <p className="text-[13px] text-[var(--dl-ink-3)]">{cur.author}</p>
                <p className="mt-3 text-[13px] font-semibold tabular-nums">
                  Page {cur.page} of {cur.pages} · {Math.round((cur.page / cur.pages) * 100)}%
                </p>
                <Meter pct={cur.page / cur.pages} tone="blue" className="mt-1.5" height={8} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {[5, 10, 20].map((n) => (
                    <button key={n} className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3" onClick={() => readPages(n)}>
                      +{n} pages
                    </button>
                  ))}
                  <button className="dl-btn dl-btn-primary dl-btn-sm h-9 px-3" onClick={finishCurrent}>
                    Finished it
                  </button>
                </div>
                <textarea className="dl-input mt-3 min-h-[70px] w-full" placeholder="Notes and favourite lines…" value={cur.notes} onChange={(e) => patchBook(cur.id, { notes: e.target.value })} aria-label="Notes" />
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[var(--dl-ink-3)]">Nothing on the go. Start one from Up next.</p>
          )}
          <div className="mt-auto pt-5">
            <p className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">Last 14 days</p>
            <Bars values={s.pagesLog} labels={s.pagesLog.map((_, i) => (i === s.pagesLog.length - 1 ? "Now" : ""))} tone="blue" highlight={s.pagesLog.length - 1} height={70} />
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={BookMarked} tone="violet" title="Up next" sub="Your pile, in reading order" />
          <div className="space-y-1.5">
            {s.queue.length === 0 && <p className="text-[13px] text-[var(--dl-ink-3)]">Your pile is empty. Add a book below.</p>}
            {s.queue.map((id, i) => {
              const b = bookById(s, id);
              if (!b) return null;
              return (
                <div key={id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2">
                  <span className="w-4 text-[12px] font-bold text-[var(--dl-ink-3)]">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold">{b.title}</p>
                    <p className="truncate text-[12px] text-[var(--dl-ink-3)]">
                      {b.author} · {b.pages} pages
                    </p>
                  </div>
                  <button className="dl-btn dl-btn-ghost dl-btn-sm h-8 px-3" onClick={() => startReading(id)}>
                    Start
                  </button>
                </div>
              );
            })}
          </div>
          <form
            className="mt-auto space-y-2 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
              const title = get("title");
              if (!title) return;
              const id = uid();
              set((l) => ({
                ...l,
                queue: [...l.queue, id],
                books: [...l.books, { id, title, author: get("author") || "Unknown", pages: Number(get("pages")) || 250, page: 0, status: "want", tone: TONES[l.books.length % TONES.length], motif: MOTIFS[l.books.length % MOTIFS.length], rating: 0, notes: "", h: 0.8, w: 44 }],
              }));
              f.reset();
            }}
          >
            <input name="title" className="dl-input h-10 w-full" placeholder="Book title" aria-label="Book title" />
            <div className="flex gap-2">
              <input name="author" className="dl-input h-10 min-w-0 flex-1" placeholder="Author" aria-label="Author" />
              <input name="pages" type="number" min={1} className="dl-input h-10 w-24" placeholder="Pages" aria-label="Pages" />
              <button type="submit" className="dl-btn dl-btn-ghost h-10 px-4">
                Add
              </button>
            </div>
          </form>
        </Panel>
      </div>

      <Panel>
        <PanelHead
          icon={LibraryIcon}
          tone="green"
          title="The shelf"
          sub={`${s.books.length} books`}
          right={
            <Select value={filter} onChange={(e) => setFilter(e.target.value as BookStatus | "all")} className="w-32" aria-label="Filter books">
              <option value="all">All</option>
              <option value="reading">Reading</option>
              <option value="want">Want to read</option>
              <option value="read">Read</option>
            </Select>
          }
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {shelf.map((b) => (
            <div key={b.id} className="flex min-w-0 flex-col">
              <Cover b={b} className="aspect-[2/3] w-full" />
              <p className="mt-2 truncate text-[12.5px] font-bold">{b.title}</p>
              <p className="truncate text-[11.5px] text-[var(--dl-ink-3)]">{b.author}</p>
              <div className="mt-1 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => patchBook(b.id, { rating: b.rating === n ? 0 : n })} aria-label={`Rate ${n}`}>
                    <Star className="h-3.5 w-3.5" style={{ color: n <= b.rating ? TONE.sun.ink : "var(--dl-line-2)" }} fill={n <= b.rating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <div className="mt-1 flex items-center gap-1">
                <select value={b.status} onChange={(e) => setStatus(b.id, e.target.value as BookStatus)} className="min-w-0 flex-1 rounded-lg bg-[var(--dl-surface-2)] px-1.5 py-1 text-[11.5px] font-semibold outline-none" aria-label={`Status of ${b.title}`}>
                  <option value="reading">Reading</option>
                  <option value="want">Want</option>
                  <option value="read">Read</option>
                </select>
                <RemoveBtn
                  onClick={() => set((l) => ({ ...l, books: l.books.filter((x) => x.id !== b.id), queue: l.queue.filter((q) => q !== b.id), currentId: l.currentId === b.id ? null : l.currentId }))}
                  label={`Remove ${b.title}`}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead icon={Flame} tone="coral" title="Reading heat" sub="Pages a day, last 12 weeks" />
          <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridAutoColumns: "minmax(0,1fr)" }}>
            {s.heat.map((v, i) => (
              <span key={i} title={`${v} pages`} className="aspect-square rounded-[4px]" style={{ background: v ? TONE.coral.ink : "var(--dl-track)", opacity: v ? 0.25 + (v / heatMax) * 0.75 : 1 }} />
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={Languages} tone="sky" title={`Learning ${s.learn.name}`} sub={`Lesson ${s.learn.lesson} · ${s.learn.xp} XP today`} />
          {card ? (
            <button onClick={() => setFlip((f) => !f)} className="flex min-h-[120px] w-full flex-col items-center justify-center rounded-2xl p-5 text-center" style={{ background: flip ? TONE.sky.soft : "var(--dl-surface-2)" }}>
              <p className="dl-display text-[22px] leading-snug">{flip ? card.a : card.q}</p>
              <p className="mt-2 text-[12px] text-[var(--dl-ink-3)]">{flip ? "Tap to see the English" : `Hint: ${card.hint} · tap to reveal`}</p>
            </button>
          ) : (
            <p className="text-[13px] text-[var(--dl-ink-3)]">No cards yet.</p>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <button
              className="dl-btn dl-btn-ghost h-10 px-4"
              onClick={() => {
                setFlip(false);
                set((l) => ({ ...l, learn: { ...l.learn, idx: (l.learn.idx + 1) % Math.max(1, l.learn.cards.length), xp: l.learn.xp + 10 } }));
              }}
            >
              Next card
            </button>
            <button
              className="dl-btn dl-btn-primary h-10 px-4"
              disabled={s.learn.doneToday}
              onClick={() =>
                set((l) => {
                  const week = [...l.learn.week];
                  week[(new Date().getDay() + 6) % 7] = true;
                  return { ...l, learn: { ...l.learn, doneToday: true, streak: l.learn.streak + 1, lesson: l.learn.lesson + 1, week } };
                })
              }
            >
              {s.learn.doneToday ? "Practised today ✓" : "I practised today"}
            </button>
          </div>
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const q = (f.elements.namedItem("q") as HTMLInputElement).value.trim();
              const a = (f.elements.namedItem("a") as HTMLInputElement).value.trim();
              if (!q || !a) return;
              set((l) => ({ ...l, learn: { ...l.learn, cards: [...l.learn.cards, { q, a, hint: a.split(" ").slice(0, 2).join(" ") }] } }));
              f.reset();
            }}
          >
            <input name="q" className="dl-input h-9 min-w-[110px] flex-1" placeholder="English" aria-label="Card front" />
            <input name="a" className="dl-input h-9 min-w-[110px] flex-1" placeholder={s.learn.name} aria-label="Card back" />
            <button type="submit" className="dl-btn dl-btn-ghost dl-btn-sm h-9 px-3">
              Add card
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
