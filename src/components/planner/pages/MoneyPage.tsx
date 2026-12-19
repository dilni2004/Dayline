"use client";

import { useState } from "react";
import { PiggyBank, Receipt, ShoppingBag, TrendingDown } from "lucide-react";
import { Meter, Metric, Panel, PanelHead, Select } from "../ui";
import { fmt, TONE, type Tone } from "../store";
import { CATS, daysUntil, isPaid, monthByCat, monthKey, money, moneyStore, nextDue, spentToday, type Cat, type MoneyState } from "../data/money";
import { Bars, PageTitle, RemoveBtn, Tick, uid } from "./common";

const TONES: Tone[] = ["sky", "violet", "green", "coral", "sun", "pink", "blue"];

export default function MoneyPage() {
  const s = moneyStore.use();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState<Cat>("food");
  if (!s) return null;
  const set = (fn: (m: MoneyState) => MoneyState) => moneyStore.update(fn);

  const spent = spentToday(s);
  const left = s.dailyBudget - spent;
  const byCat = monthByCat(s);
  const monthTotal = Object.values(byCat).reduce((a, b) => a + b, 0);
  const maxCat = Math.max(1, ...Object.values(byCat));
  const bills = [...s.bills].sort((a, b) => daysUntil(a.day) - daysUntil(b.day));
  const dueSoon = bills.filter((b) => !isPaid(b)).reduce((n, b) => n + b.amount, 0);
  const saved = s.jars.reduce((n, j) => n + j.saved, 0);

  const addSpend = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!label.trim() || !n) return;
    const d = new Date();
    set((m) => ({ ...m, spends: [...m.spends, { id: uid(), label: label.trim(), amount: n, cat, at: fmt(d.getHours() * 60 + d.getMinutes()) }] }));
    setLabel("");
    setAmount("");
  };

  return (
    <div className="space-y-5 pb-6">
      <PageTitle eyebrow="Money" title="Calm about money" sub="Today's budget, this month's spending, bills and savings." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Left today" value={money(left)} sub={`of ${money(s.dailyBudget)}`} tone={left >= 0 ? "green" : "coral"} pct={Math.max(0, left) / s.dailyBudget} />
        <Metric label="This month" value={money(monthTotal)} sub={`budget ${money(s.monthBudget)}`} tone="sun" pct={monthTotal / s.monthBudget} />
        <Metric label="Bills to pay" value={money(dueSoon)} sub={`${bills.filter((b) => !isPaid(b)).length} unpaid`} tone="blue" />
        <Metric label="Saved" value={money(saved)} sub={`in ${s.jars.length} jars`} tone="violet" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead
            icon={Receipt}
            tone="green"
            title="Today's spending"
            sub={`${money(spent, 2)} spent`}
            right={
              <label className="flex items-center gap-1.5 text-[12px] text-[var(--dl-ink-3)]">
                Daily
                <input type="number" min={0} className="dl-input h-9 w-20" value={s.dailyBudget} onChange={(e) => set((m) => ({ ...m, dailyBudget: Math.max(0, Number(e.target.value) || 0) }))} aria-label="Daily budget" />
              </label>
            }
          />
          <Meter pct={spent / Math.max(1, s.dailyBudget)} tone={left >= 0 ? "green" : "coral"} className="mb-4" />
          <div className="space-y-1.5">
            {s.spends.length === 0 && <p className="text-[13px] text-[var(--dl-ink-3)]">No spending yet today.</p>}
            {s.spends.map((x) => (
              <div key={x.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATS[x.cat].color }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold">{x.label}</p>
                  <p className="text-[11.5px] text-[var(--dl-ink-3)]">
                    {CATS[x.cat].label} · {x.at}
                  </p>
                </div>
                <span className="text-[13.5px] font-bold tabular-nums">{money(x.amount, 2)}</span>
                <RemoveBtn onClick={() => set((m) => ({ ...m, spends: m.spends.filter((y) => y.id !== x.id) }))} label={`Remove ${x.label}`} />
              </div>
            ))}
          </div>
          <form onSubmit={addSpend} className="mt-auto flex flex-wrap gap-2 pt-4">
            <input className="dl-input h-10 min-w-[120px] flex-1" placeholder="What for?" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Spend label" />
            <input className="dl-input h-10 w-24" type="number" step="0.01" min={0} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount" />
            <Select value={cat} onChange={(e) => setCat(e.target.value as Cat)} className="w-32" aria-label="Category">
              {(Object.keys(CATS) as Cat[]).map((c) => (
                <option key={c} value={c}>
                  {CATS[c].label}
                </option>
              ))}
            </Select>
            <button type="submit" className="dl-btn dl-btn-primary h-10 px-4" disabled={!label.trim() || !Number(amount)}>
              Add
            </button>
          </form>
          <button
            className="mt-2 self-start text-[12px] font-semibold text-[var(--dl-ink-3)] hover:text-[var(--dl-primary)]"
            onClick={() =>
              set((m) => {
                const months = [...m.months];
                const last = months[months.length - 1];
                if (last) months[months.length - 1] = { ...last, spent: Math.round(last.spent + spentToday(m)) };
                return { ...m, months, spends: [] };
              })
            }
          >
            Start a new day (moves today into this month)
          </button>
        </Panel>

        <Panel>
          <PanelHead icon={ShoppingBag} tone="sun" title="This month by category" sub={`${money(monthTotal)} so far`} />
          <div className="space-y-3">
            {(Object.keys(CATS) as Cat[]).map((c) => (
              <div key={c}>
                <div className="mb-1 flex justify-between text-[12.5px]">
                  <span className="font-semibold">{CATS[c].label}</span>
                  <span className="tabular-nums text-[var(--dl-ink-2)]">{money(byCat[c])}</span>
                </div>
                <Meter pct={byCat[c] / maxCat} tone={CATS[c].tone} />
              </div>
            ))}
          </div>
          <div className="mt-auto pt-5">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-[var(--dl-ink-3)] uppercase">
              <TrendingDown className="h-3.5 w-3.5" /> Last six months
            </p>
            <Bars values={s.months.map((m) => m.spent)} labels={s.months.map((m) => m.m)} tone="sun" highlight={s.months.length - 1} height={80} format={(n) => `${(n / 1000).toFixed(1)}k`} />
          </div>
        </Panel>

        <Panel>
          <PanelHead icon={Receipt} tone="blue" title="Bills and subscriptions" sub="Tick when paid. Unpaid bills show on the calendar." />
          <div className="space-y-1.5">
            {bills.map((b) => {
              const paid = isPaid(b);
              const d = daysUntil(b.day);
              return (
                <div key={b.id} className="flex items-center gap-3 rounded-xl bg-[var(--dl-surface-2)] px-3 py-2" style={{ opacity: paid ? 0.55 : 1 }}>
                  <Tick on={paid} onClick={() => set((m) => ({ ...m, bills: m.bills.map((x) => (x.id === b.id ? { ...x, paidMonth: paid ? null : monthKey(nextDue(x.day)) } : x)) }))} label={`Mark ${b.name} paid`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold">{b.name}</p>
                    <p className="text-[11.5px] text-[var(--dl-ink-3)]">
                      {b.kind === "sub" ? "Subscription" : "Bill"} · {paid ? "paid" : d === 0 ? "due today" : `due in ${d} day${d === 1 ? "" : "s"}`}
                    </p>
                  </div>
                  <span className="text-[13.5px] font-bold tabular-nums">{money(b.amount)}</span>
                  <RemoveBtn onClick={() => set((m) => ({ ...m, bills: m.bills.filter((x) => x.id !== b.id) }))} label={`Remove ${b.name}`} />
                </div>
              );
            })}
          </div>
          <form
            className="mt-auto flex flex-wrap gap-2 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
              const name = get("name");
              const amt = Number(get("amt"));
              const day = Math.min(31, Math.max(1, Number(get("day")) || 1));
              if (!name || !amt) return;
              set((m) => ({ ...m, bills: [...m.bills, { id: uid(), name, amount: amt, day, tone: TONES[m.bills.length % TONES.length], kind: "bill", paidMonth: null }] }));
              f.reset();
            }}
          >
            <input name="name" className="dl-input h-10 min-w-[120px] flex-1" placeholder="New bill" aria-label="Bill name" />
            <input name="amt" type="number" min={0} step="0.01" className="dl-input h-10 w-24" placeholder="Amount" aria-label="Bill amount" />
            <input name="day" type="number" min={1} max={31} className="dl-input h-10 w-20" placeholder="Day" aria-label="Day of month due" />
            <button type="submit" className="dl-btn dl-btn-ghost h-10 px-4">
              Add
            </button>
          </form>
        </Panel>

        <Panel>
          <PanelHead icon={PiggyBank} tone="violet" title="Savings jars" sub="Goals in Plans read these too" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {s.jars.map((j) => {
              const p = j.saved / Math.max(1, j.goal);
              const months = Math.ceil(Math.max(0, j.goal - j.saved) / Math.max(1, j.monthly));
              return (
                <div key={j.id} className="rounded-2xl bg-[var(--dl-surface-2)] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[22px]">{j.emoji}</span>
                    <p className="min-w-0 flex-1 truncate text-[14px] font-bold">{j.name}</p>
                    <RemoveBtn onClick={() => set((m) => ({ ...m, jars: m.jars.filter((x) => x.id !== j.id) }))} label={`Remove jar ${j.name}`} />
                  </div>
                  <p className="dl-display mt-1 text-[24px] leading-none tabular-nums">
                    {money(j.saved)} <span className="text-[14px] text-[var(--dl-ink-3)]">/ {money(j.goal)}</span>
                  </p>
                  <Meter pct={p} tone={j.tone} className="my-2" />
                  <p className="text-[11.5px] text-[var(--dl-ink-3)]">{p >= 1 ? "Done! 🎉" : `About ${months} month${months === 1 ? "" : "s"} at ${money(j.monthly)}/mo`}</p>
                  <div className="mt-2 flex gap-1.5">
                    {[10, 50, 100].map((n) => (
                      <button key={n} className="dl-btn dl-btn-ghost dl-btn-sm h-8 flex-1 px-0 text-[12px]" onClick={() => set((m) => ({ ...m, jars: m.jars.map((x) => (x.id === j.id ? { ...x, saved: x.saved + n } : x)) }))} style={{ color: TONE[j.tone].ink }}>
                        +{n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <form
            className="mt-auto flex flex-wrap gap-2 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
              const name = get("name");
              const goal = Number(get("goal"));
              if (!name || !goal) return;
              set((m) => ({ ...m, jars: [...m.jars, { id: uid(), name, goal, saved: 0, monthly: Math.round(goal / 12), tone: TONES[m.jars.length % TONES.length], emoji: "🫙" }] }));
              f.reset();
            }}
          >
            <input name="name" className="dl-input h-10 min-w-[120px] flex-1" placeholder="New jar, like “Holiday”" aria-label="Jar name" />
            <input name="goal" type="number" min={1} className="dl-input h-10 w-28" placeholder="Goal" aria-label="Jar goal" />
            <button type="submit" className="dl-btn dl-btn-ghost h-10 px-4">
              Add jar
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
