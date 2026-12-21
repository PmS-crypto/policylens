"use client";

import { matchPolicies } from "@/lib/match";
import { EMPLOYER_POLICY } from "@/lib/policies";
import { SCENARIOS, headlineScenario, simulate } from "@/lib/simulate";
import type { Policy, Profile } from "@/lib/types";
import type { Owned } from "./OwnPlan";
import Tweaks from "./Tweaks";
import { AURA, Aura, Icon, Money, inrShort } from "./ui";

/**
 * The plan you already have, run through your family's likely hospital bills:
 * what it pays on each, where it falls short, and whether a new plan would do better.
 */
export default function Check({
  policy,
  owned,
  profile,
  onChange,
  onBill,
  onSeePlans,
  onEdit,
}: {
  policy: Policy;
  owned: Owned;
  profile: Profile;
  onChange: (p: Profile) => void;
  onBill: (scenarioId: string) => void;
  onSeePlans: () => void;
  onEdit: () => void;
}) {
  const year = owned.held + 1;
  const head = headlineScenario(profile);
  const scenarios = [head.scenario, ...SCENARIOS.filter((s) => s.id !== head.scenario.id && s.relevant(profile))];
  const runs = scenarios.map((s) => ({ s, r: simulate(policy, owned.si, profile, s, { year, room: "private" }) }));
  const top = runs[0].r;
  const sentence = head.sentence.replace(/ (this year|next year|in \d+ years)$/i, "") + " this year";

  // Every reason the plan doesn't pay, across all the bills, biggest first.
  // The two room-limit lines (room and the cut to the doctor's bill) are one cause, so they count as one gap.
  const gaps = new Map<string, { label: string; amount: number; note: string }>();
  for (const { r } of runs) {
    const perBill = new Map<string, { label: string; amount: number; note: string }>();
    for (const l of r.lines) {
      const key = l.clauseId === "room" ? "room" : l.label;
      const cur = perBill.get(key);
      perBill.set(key, cur ? { ...cur, amount: cur.amount + l.amount } : key === "room" ? { label: "Room limit cuts the whole bill", amount: l.amount, note: `${l.note} Pick a bigger room and the plan cuts doctor and surgery costs too.` } : { ...l });
    }
    for (const [k, g] of perBill) if ((gaps.get(k)?.amount ?? 0) < g.amount) gaps.set(k, g);
  }
  const gapList = [...gaps.values()].sort((a, b) => b.amount - a.amount).slice(0, 3);
  const isJob = policy.id === EMPLOYER_POLICY.id;

  // The best new plan for this family, once its own waiting times are over.
  const best = matchPolicies(profile).matches[0];
  const bestRun = best && best.policy.id !== policy.id ? simulate(best.policy, best.sumInsured, profile, head.scenario, { year: 4, room: "private" }) : null;
  // Compare fairly: both plans once their waiting times are over.
  const ownLater = simulate(policy, owned.si, profile, head.scenario, { year: Math.max(year, 4), room: "private" });
  const better = bestRun && bestRun.insurerPays - ownLater.insurerPays > ownLater.bill * 0.1;

  return (
    <div className="pb-12">
      <header className="px-6 pt-2">
        <h1 className="display text-[34px] leading-[1.05]">What your plan pays</h1>
        <button onClick={onEdit} className="mt-3 flex items-center gap-1.5 text-left text-[15px] text-ink-soft">
          {policy.name}, ₹{owned.si} lakh cover
          <span className="font-semibold text-accent">Change</span>
        </button>
        <Tweaks profile={profile} onChange={onChange} noBudget />
      </header>

      <div className="mx-5 mt-6 overflow-hidden rounded-[32px] shadow-e2">
        <Aura colors={top.youPay === 0 ? AURA.mint : AURA.ember} scrim className="px-6 pb-6 pt-6 text-white">
          <button onClick={() => onBill(head.scenario.id)} className="block w-full text-left">
            <p className="max-w-[32ch] text-[14px] leading-snug opacity-90">
              {sentence}, {top.blocked ? "your plan pays nothing yet. You pay" : "your plan pays"}
            </p>
            <Money value={top.blocked ? top.youPay : top.insurerPays} className="mt-1 block text-[56px]" />
            <p className="text-[14px] font-medium">
              {top.blocked ? "It's too soon. The plan makes you wait." : top.youPay === 0 ? `of the ${inrShort(top.bill)} bill. You pay nothing.` : `of the ${inrShort(top.bill)} bill. You pay ${inrShort(top.youPay)}.`}
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/25" aria-hidden>
              <div className="h-full rounded-full bg-white" style={{ width: `${top.bill ? (top.insurerPays / top.bill) * 100 : 0}%` }} />
            </div>
          </button>
        </Aura>
      </div>

      <section className="mt-8 px-5">
        <h2 className="title px-1 text-[20px]">Other hospital visits</h2>
        <ul className="mt-3 overflow-hidden rounded-[24px] bg-surface shadow-e1 ring-1 ring-line">
          {runs.slice(1).map(({ s, r }) => (
            <li key={s.id} className="border-b border-line last:border-0">
              <button onClick={() => onBill(s.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-soft">
                    {r.blocked ? "Too soon: pays nothing yet" : `Plan pays ${inrShort(r.insurerPays)} of ${inrShort(r.bill)}`}
                  </span>
                </span>
                <span className="text-right">
                  <span className={`money block text-[18px] ${r.youPay === 0 ? "text-paid" : "text-owe"}`}>{r.youPay === 0 ? "₹0" : inrShort(r.youPay)}</span>
                  <span className="block text-[11.5px] text-ink-soft">you pay</span>
                </span>
                <Icon name="arrow" size={14} className="text-ink-soft" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 px-5">
        <h2 className="title px-1 text-[20px]">{gapList.length || isJob ? "Where your plan falls short" : "No gaps found"}</h2>
        {gapList.length === 0 && !isJob ? (
          <p className="mt-3 rounded-[24px] bg-paid-soft p-5 text-[15px] leading-relaxed">Your plan pays every one of these bills in full. Keep it, and renew it on time.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {isJob && <Gap label="Ends when you leave your job" note="Your family loses this cover the day you leave or retire. A plan of your own stays with you." />}
            {gapList.map((g) => (
              <Gap key={g.label} label={g.label} note={g.note} amount={g.amount} />
            ))}
          </ul>
        )}
      </section>

      {better && best && bestRun && (
        <section className="mx-5 mt-8 rounded-[28px] bg-accent-soft p-5">
          <p className="title text-[17px]">A new plan could pay more</p>
          <p className="mt-2 text-[14.5px] leading-relaxed">
            Once waiting times are over, {best.policy.name} would pay {inrShort(bestRun.insurerPays)} on the same bill. Yours would pay {inrShort(ownLater.insurerPays)}. It costs about {inrShort(best.premium)} a year. A new plan starts its own waits, so {isJob ? "add it alongside your job cover" : "don't drop your plan until the new one's waits are over"}.
          </p>
          <button onClick={onSeePlans} className="mt-4 flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold text-on-primary shadow-e1">
            See plans that do better
            <Icon name="arrow" size={16} />
          </button>
        </section>
      )}

      <p className="mt-10 px-6 text-[13px] leading-relaxed text-ink-soft">
        Bills are estimates from usual hospital prices and the plan&apos;s rules. {isJob ? "Job plans differ: ask your HR team for the policy wording." : "The plans here are examples; your policy wording always wins."}
      </p>
    </div>
  );
}

function Gap({ label, note, amount }: { label: string; note: string; amount?: number }) {
  return (
    <li className="flex gap-3 rounded-[20px] bg-surface px-4 py-3.5 shadow-e1 ring-1 ring-line">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-owe-soft text-owe">
        <Icon name="info" size={14} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-semibold">{label}</span>
          {amount !== undefined && <span className="money shrink-0 text-[15px] text-owe">up to {inrShort(amount)}</span>}
        </span>
        <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-soft">{note}</span>
      </span>
    </li>
  );
}
