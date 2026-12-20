"use client";

import { headlineScenario, simulate } from "@/lib/simulate";
import type { Match, Profile } from "@/lib/types";
import Tweaks from "./Tweaks";
import { Aura, Icon, Money, PLAN_AURAS, ReasonRow, Seal, inrShort } from "./ui";

export interface PlanGroup {
  /** Shown only when the family is split into two plans. */
  title?: string;
  profile: Profile;
  matches: Match[];
}

/** The answer: the three plans that pay best for this family, each led by what it pays on their likeliest bill. */
export default function Plans({
  groups,
  notes,
  profile,
  onChange,
  onBill,
  onPick,
  onRestart,
}: {
  groups: PlanGroup[];
  notes: Record<string, string>;
  profile: Profile;
  onChange: (p: Profile) => void;
  onBill: (group: number, policyId: string) => void;
  onPick: (group: number, policyId: string) => void;
  onRestart: () => void;
}) {
  const split = groups.length > 1;
  return (
    <div className="pb-12">
      <header className="px-6 pt-2">
        <h1 className="display text-[34px] leading-[1.05]">{split ? "Two plans work best" : "Your 3 best plans"}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          {split
            ? `No single plan takes everyone together. Two plans work better anyway: ${groups.map((g) => g.title?.replace(/^For /, "")).join(" and ")} each get their own cover.`
            : "Each one shows what it would really pay if someone goes to hospital."}
        </p>
        <Tweaks profile={profile} onChange={onChange} />
      </header>

      {groups.map((g, gi) => (
        <section key={gi} className="mt-8">
          {g.title && <h2 className="title px-6 text-[22px]">{g.title}</h2>}
          {g.matches.length === 0 ? (
            <p className="mx-5 mt-4 rounded-[24px] bg-surface p-5 text-[15px] leading-relaxed shadow-e1 ring-1 ring-line">No plan here takes this family. Try changing an age.</p>
          ) : (
            <>
              <BudgetNote profile={g.profile} matches={g.matches} />
              <div className="mt-4 space-y-5 px-5">
                {shortlist(g).map((m, i) => (
                  <PlanCard key={m.policy.id} m={m} i={i} profile={g.profile} note={notes[`${gi}:${m.policy.id}`]} onBill={() => onBill(gi, m.policy.id)} onPick={() => onPick(gi, m.policy.id)} />
                ))}
              </div>
            </>
          )}
        </section>
      ))}

      <p className="mt-10 px-6 text-[13px] leading-relaxed text-ink-soft">
        We rank plans with plain maths on what you told us. No one pays us to rank them. Bills are estimates, and the plans and prices here are examples.
      </p>
      <button onClick={onRestart} className="mx-6 mt-4 text-[14px] font-semibold text-accent">
        Start over
      </button>
    </div>
  );
}

function PlanCard({ m, i, profile, note, onBill, onPick }: { m: Match; i: number; profile: Profile; note?: string; onBill: () => void; onPick: () => void }) {
  const head = headlineScenario(profile);
  const r = simulate(m.policy, m.sumInsured, profile, head.scenario, { year: head.year, room: "private" });
  const paidPct = r.bill ? (r.insurerPays / r.bill) * 100 : 0;
  // Two strengths and the main thing to watch, so the trade-off is never hidden.
  const good = m.reasons.filter((x) => x.kind === "good").slice(0, 2);
  const watch = m.reasons.find((x) => x.kind !== "good");
  const reasons = watch ? [...good, watch] : good;

  return (
    <article className="overflow-hidden rounded-[32px] bg-surface shadow-e2 ring-1 ring-line">
      <Aura colors={PLAN_AURAS[i % 3]} scrim className="relative px-6 pb-6 pt-5 text-white">
        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold backdrop-blur">{m.label}</span>
        <p className="mt-6 text-[13px] opacity-85">{m.policy.insurer}</p>
        <h3 className="display text-[30px]">{m.policy.name}</h3>

        <button onClick={onBill} className="mt-5 block w-full text-left">
          <p className="max-w-[32ch] text-[14px] leading-snug opacity-90">
            {head.sentence}, {r.blocked ? "this plan pays nothing yet. You pay" : "this plan pays"}
          </p>
          <Money value={r.blocked ? r.youPay : r.insurerPays} className="mt-1 block text-[56px]" />
          <p className="text-[14px] font-medium">
            {r.blocked ? "It's too soon. The plan makes you wait." : r.youPay === 0 ? `of the ${inrShort(r.bill)} bill. You pay nothing.` : `of the ${inrShort(r.bill)} bill. You pay ${inrShort(r.youPay)}.`}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div className="h-full rounded-full bg-white" style={{ width: `${paidPct}%` }} />
          </div>
        </button>
      </Aura>

      <div className="grid grid-cols-2 divide-x divide-line border-b border-line">
        <div className="px-6 py-4">
          <Money value={m.premium} className="text-[26px]" />
          <p className="mt-1 text-[12.5px] text-ink-soft">a year</p>
        </div>
        <div className="px-6 py-4">
          <span className="money text-[26px]">₹{m.sumInsured}L</span>
          <p className="mt-1 text-[12.5px] text-ink-soft">cover</p>
        </div>
      </div>

      <div className="px-6 pb-6 pt-5">
        {note ? (
          <p className="rise text-[15px] leading-relaxed">{note}</p>
        ) : (
          <div className="space-y-2.5" aria-label="Writing explanation">
            <div className="h-3 animate-pulse rounded-full bg-surface-2" />
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-surface-2" />
          </div>
        )}
        <ul className="mt-5 space-y-5 border-t border-line pt-5">
          {reasons.map((x) => (
            <ReasonRow key={x.title} r={x} />
          ))}
        </ul>
        <div className="mt-5">
          <Seal>
            Checked against plan wording {m.policy.docVersion}
          </Seal>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button onClick={onBill} className="rounded-full py-4 text-[14.5px] font-semibold ring-1 ring-line">
            See the bill
          </button>
          <button onClick={onPick} className="flex items-center justify-center gap-1.5 rounded-full bg-primary py-4 text-[14.5px] font-semibold text-on-primary shadow-e2">
            Pick this
            <Icon name="arrow" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

/** The top 3, but if none fits the budget and one further down does, it takes the third spot. */
export function shortlist(g: PlanGroup): Match[] {
  const top = g.matches.slice(0, 3);
  const budget = g.profile.budget;
  if (!budget || top.some((m) => m.premium <= budget)) return top;
  const fits = g.matches.find((m) => m.premium <= budget);
  return fits ? [...top.slice(0, 2), { ...fits, label: "Fits your budget" }] : top;
}

/** If the best plan costs more than the budget, name the best one that fits instead of hiding the gap. */
function BudgetNote({ profile, matches }: { profile: Profile; matches: Match[] }) {
  const budget = profile.budget;
  const best = matches[0];
  if (!budget || !best || best.premium <= budget) return null;
  const fits = matches.find((m) => m.premium <= budget);
  return (
    <p className="mx-5 mt-4 rounded-[20px] bg-warn-soft px-4 py-3 text-[14px] leading-relaxed text-warn">
      {fits
        ? `The best plan costs ${inrShort(best.premium - budget)} more than your budget. ${fits.policy.name} fits, at ${inrShort(fits.premium)} a year.`
        : `Every plan costs more than ${inrShort(budget)} a year for your family. These pay the most for the money.`}
    </p>
  );
}
