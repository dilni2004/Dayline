"use client";

import { useState } from "react";
import { Cake, Car, CookingPot, Droplets, Phone, RefreshCw, ShoppingCart, Sparkles, Sprout, Trash2, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { Panel, PanelHead, Select } from "../ui";
import { TONE, type Tone } from "../store";
import { daysUntil, familyStore, type FamilyState, type Item, type Person, type Rota } from "../data/family";
import { AddRow, PageTitle, RemoveBtn, Tick, uid } from "./common";

const ROTA_ICON: Record<Rota["icon"], LucideIcon> = { car: Car, pan: CookingPot, dish: UtensilsCrossed, bin: Trash2 };
const TONES: Tone[] = ["coral", "blue", "sun", "violet", "green", "pink", "sky"];

function Avatar({ p, size = 44 }: { p: Person | undefined; size?: number }) {
  if (!p) return null;
  if (p.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.photo} alt={p.name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: TONE[p.tone].bg, fontSize: size * 0.4 }} title={p.name}>
      {p.name[0]}
    </span>
  );
}

export default function FamilyPage() {
  const s = familyStore.use();
  const [spun, setSpun] = useState<string | null>(null);
  if (!s) return null;
  const set = (fn: (f: FamilyState) => FamilyState) => familyStore.update(fn);
  const person = (id: string) => s.people.find((p) => p.id === id);

  const list = (key: "chores" | "groceries", title: string, Icon: LucideIcon, tone: Tone) => {
    const items: Item[] = s[key];
    return (
      <Panel>
        <PanelHead icon={Icon} tone={tone} title={title} sub={`${items.filter((x) => !x.done).length} left`} />
        <div className="space-y-1.5">
          {items.map((x) => (
            <div key={x.id} className="flex items-center gap-2.5">
              <Tick
                on={x.done}
                onClick={() =>
                  set((f) => ({
                    ...f,
                    [key]: f[key].map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)),
                    week: key === "chores" ? { ...f.week, [x.who]: Math.max(0, (f.week[x.who] ?? 0) + (x.done ? -1 : 1)) } : f.week,
                  }))
                }
                label={`Mark ${x.text} done`}
              />
              <span className="min-w-0 flex-1 truncate text-[13.5px]" style={{ textDecoration: x.done ? "line-through" : undefined, opacity: x.done ? 0.55 : 1 }}>
                {x.text}
                {x.from === "meals" && <span className="dl-chip dl-chip-mint ml-2">meal plan</span>}
              </span>
              <select
                value={x.who}
                onChange={(e) => set((f) => ({ ...f, [key]: f[key].map((y) => (y.id === x.id ? { ...y, who: e.target.value } : y)) }))}
                className="max-w-[90px] truncate rounded-lg bg-[var(--dl-surface-2)] px-1.5 py-1 text-[11.5px] font-semibold outline-none"
                aria-label={`Who does ${x.text}`}
              >
                {s.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <RemoveBtn onClick={() => set((f) => ({ ...f, [key]: f[key].filter((y) => y.id !== x.id) }))} label={`Remove ${x.text}`} />
            </div>
          ))}
        </div>
        <AddRow className="mt-auto pt-4" placeholder={key === "chores" ? "Add a job" : "Add to the shopping list"} onAdd={(text) => set((f) => ({ ...f, [key]: [...f[key], { id: uid(), text, who: f.people[0]?.id ?? "", done: false }] }))} />
        {items.some((x) => x.done) && (
          <button className="mt-2 self-start text-[12px] font-semibold text-[var(--dl-ink-3)] hover:text-[var(--dl-primary)]" onClick={() => set((f) => ({ ...f, [key]: f[key].filter((y) => !y.done) }))}>
            Clear ticked items
          </button>
        )}
      </Panel>
    );
  };

  const birthdays = [...s.birthdays].sort((a, b) => daysUntil(a.date) - daysUntil(b.date));

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Family & home" title="Everyone, in one place" sub="Whose turn it is, shared lists, birthdays, friends and plants." />

      <Panel>
        <PanelHead icon={Users} tone="coral" title="The household" sub="Chores done this week" />
        <div className="flex flex-wrap gap-4">
          {s.people.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-[var(--dl-surface-2)] py-2 pr-4 pl-2">
              <Avatar p={p} />
              <div>
                <p className="text-[14px] font-bold">{p.name}</p>
                <p className="text-[12px] text-[var(--dl-ink-3)]">
                  {p.role} · {s.week[p.id] ?? 0} done
                </p>
              </div>
              <RemoveBtn onClick={() => set((f) => ({ ...f, people: f.people.filter((x) => x.id !== p.id) }))} label={`Remove ${p.name}`} />
            </div>
          ))}
        </div>
        <AddRow
          className="mt-4 max-w-md"
          placeholder="Add a person"
          onAdd={(name) => set((f) => ({ ...f, people: [...f.people, { id: uid(), name, role: "Family", tone: TONES[f.people.length % TONES.length], look: { skin: "#d9a07a", hair: "#2b1d16", hairStyle: "short", shirt: "#3451e8" } }] }))}
        />
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead icon={RefreshCw} tone="blue" title="Whose turn" sub="Tap Done to pass it on" />
          <div className="space-y-2">
            {s.rota.map((r) => {
              const Icon = ROTA_ICON[r.icon];
              const now = person(r.order[r.turn % Math.max(1, r.order.length)]);
              const next = person(r.order[(r.turn + 1) % Math.max(1, r.order.length)]);
              return (
                <div key={r.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2.5">
                  <Icon className="h-5 w-5 shrink-0 text-[var(--dl-ink-3)]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold">{r.job}</p>
                    <p className="truncate text-[12px] text-[var(--dl-ink-3)]">
                      {now ? `${now.name}'s turn` : "Nobody yet"}
                      {next && next !== now ? ` · then ${next.name}` : ""}
                    </p>
                  </div>
                  <Avatar p={now} size={32} />
                  <button className="dl-btn dl-btn-ghost dl-btn-sm h-8 px-3" onClick={() => set((f) => ({ ...f, rota: f.rota.map((x) => (x.id === r.id ? { ...x, turn: (x.turn + 1) % Math.max(1, x.order.length) } : x)) }))}>
                    Done
                  </button>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={Sparkles} tone="violet" title="Chore wheel" sub="Can't decide? Spin for a job" />
          <div className="flex flex-wrap gap-1.5">
            {s.wheel.map((w) => (
              <span key={w} className="dl-chip" style={{ background: w === spun ? TONE.violet.ink : "var(--dl-surface-2)", color: w === spun ? "#fff" : "var(--dl-ink-2)" }}>
                {w}
              </span>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-3 pt-5">
            <button className="dl-btn dl-btn-primary h-10 px-5" onClick={() => setSpun(s.wheel[Math.floor(Math.random() * s.wheel.length)] ?? null)}>
              Spin
            </button>
            {spun && (
              <button
                className="dl-btn dl-btn-ghost h-10 px-4"
                onClick={() => {
                  set((f) => ({ ...f, chores: [...f.chores, { id: uid(), text: spun, who: f.people[0]?.id ?? "", done: false }] }));
                  setSpun(null);
                }}
              >
                Add “{spun}” to jobs
              </button>
            )}
          </div>
        </Panel>

        {list("chores", "Jobs around the house", Sparkles, "sun")}
        {list("groceries", "Shopping list", ShoppingCart, "green")}

        <Panel>
          <PanelHead icon={Cake} tone="pink" title="Birthdays" sub="They also show on the calendar" />
          <div className="space-y-1.5">
            {birthdays.map((b) => {
              const d = daysUntil(b.date);
              const [m, day] = b.date.split("-").map(Number);
              return (
                <div key={b.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full text-[15px]" style={{ background: TONE[b.tone].soft }}>
                    🎂
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold">
                      {b.name}
                      {b.age ? ` turns ${b.age}` : ""}
                    </p>
                    <p className="text-[12px] text-[var(--dl-ink-3)]">{new Date(2000, m - 1, day).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>
                  </div>
                  <span className="text-[12.5px] font-bold" style={{ color: d <= 7 ? TONE.pink.ink : "var(--dl-ink-3)" }}>
                    {d === 0 ? "Today!" : `${d}d`}
                  </span>
                  <RemoveBtn onClick={() => set((f) => ({ ...f, birthdays: f.birthdays.filter((x) => x.id !== b.id) }))} label={`Remove ${b.name}`} />
                </div>
              );
            })}
          </div>
          <form
            className="mt-auto flex flex-wrap gap-2 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const name = (f.elements.namedItem("name") as HTMLInputElement).value.trim();
              const date = (f.elements.namedItem("date") as HTMLInputElement).value;
              if (!name || !date) return;
              set((st) => ({ ...st, birthdays: [...st.birthdays, { id: uid(), name, date: date.slice(5), tone: TONES[st.birthdays.length % TONES.length] }] }));
              f.reset();
            }}
          >
            <input name="name" className="dl-input h-10 min-w-[120px] flex-1" placeholder="Name" aria-label="Birthday name" />
            <input name="date" type="date" className="dl-input h-10" aria-label="Birthday date" />
            <button type="submit" className="dl-btn dl-btn-ghost h-10 px-4">
              Add
            </button>
          </form>
        </Panel>

        <Panel>
          <PanelHead icon={Phone} tone="green" title="Keep in touch" sub="Who's due a call" />
          <div className="space-y-1.5">
            {[...s.friends]
              .sort((a, b) => b.last / b.every - a.last / a.every)
              .map((x) => {
                const late = x.last >= x.every;
                return (
                  <div key={x.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: late ? TONE.coral.ink : TONE.green.ink }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold">{x.name}</p>
                      <p className="text-[12px] text-[var(--dl-ink-3)]">
                        {x.last === 0 ? "Talked today" : `${x.last} days ago`} · every {x.every} days
                      </p>
                    </div>
                    <button className="dl-btn dl-btn-ghost dl-btn-sm h-8 px-3" onClick={() => set((f) => ({ ...f, friends: f.friends.map((y) => (y.id === x.id ? { ...y, last: 0 } : y)) }))}>
                      Called
                    </button>
                    <RemoveBtn onClick={() => set((f) => ({ ...f, friends: f.friends.filter((y) => y.id !== x.id) }))} label={`Remove ${x.name}`} />
                  </div>
                );
              })}
          </div>
          <AddRow className="mt-auto pt-4" placeholder="Add someone to keep in touch with" onAdd={(name) => set((f) => ({ ...f, friends: [...f.friends, { id: uid(), name, last: 0, every: 14, tone: TONES[f.friends.length % TONES.length] }] }))} />
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHead icon={Sprout} tone="green" title="Plants" sub={`${s.plants.filter((p) => p.since >= p.every).length} thirsty`} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {s.plants.map((p) => {
              const thirsty = p.since >= p.every;
              return (
                <div key={p.id} className="flex flex-col items-center rounded-2xl bg-[var(--dl-surface-2)] p-3 text-center">
                  <span className="text-[30px]">{p.kind === "cactus" ? "🌵" : p.kind === "fern" ? "🌿" : p.kind === "snake" ? "🪴" : "🌱"}</span>
                  <p className="mt-1 text-[13.5px] font-bold">{p.name}</p>
                  <p className="text-[11.5px]" style={{ color: thirsty ? TONE.coral.ink : "var(--dl-ink-3)" }}>
                    {thirsty ? "Needs water" : `Water in ${p.every - p.since} day${p.every - p.since === 1 ? "" : "s"}`}
                  </p>
                  <button className="dl-btn dl-btn-ghost dl-btn-sm mt-2 h-8 px-3" onClick={() => set((f) => ({ ...f, plants: f.plants.map((x) => (x.id === p.id ? { ...x, since: 0 } : x)) }))}>
                    <Droplets className="h-3.5 w-3.5" /> Watered
                  </button>
                </div>
              );
            })}
          </div>
          <form
            className="mt-4 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const name = (f.elements.namedItem("name") as HTMLInputElement).value.trim();
              const every = Number((f.elements.namedItem("every") as HTMLInputElement).value) || 7;
              const kind = (f.elements.namedItem("kind") as HTMLSelectElement).value as "monstera";
              if (!name) return;
              set((st) => ({ ...st, plants: [...st.plants, { id: uid(), name, kind, every, since: 0 }] }));
              f.reset();
            }}
          >
            <input name="name" className="dl-input h-10 min-w-[120px] flex-1" placeholder="New plant's name" aria-label="Plant name" />
            <Select name="kind" className="w-32" aria-label="Plant kind" defaultValue="monstera">
              <option value="monstera">Leafy</option>
              <option value="cactus">Cactus</option>
              <option value="fern">Fern</option>
              <option value="snake">Snake plant</option>
            </Select>
            <input name="every" type="number" min={1} className="dl-input h-10 w-28" placeholder="Every N days" aria-label="Water every N days" />
            <button type="submit" className="dl-btn dl-btn-ghost h-10 px-4">
              Add
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
