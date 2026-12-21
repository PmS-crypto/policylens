"use client";

import { useState } from "react";
import { CITY_LABEL } from "@/lib/profile";
import { SCENARIOS, YEAR_LABEL, headlineScenario, simulate } from "@/lib/simulate";
import type { Match, Profile } from "@/lib/types";
import { Icon, Money, Segmented, Sheet, inrShort } from "./ui";

/** One plan's bill, line by line: what the hospital charges, what the plan won't pay and why, and what's left for you. */
export default function PlanBill({
  m,
  profile,
  onPick,
  onClose,
  check,
}: {
  m: Pick<Match, "policy" | "sumInsured">;
  profile: Profile;
  onPick?: () => void;
  onClose: () => void;
  /** Checking a plan you already have: the year is fixed by how long you've had it, and the bill opens on the visit you tapped. */
  check?: { year: number; startId: string };
}) {
  const head = headlineScenario(profile);
  const scenarios = [head.scenario, ...SCENARIOS.filter((s) => s.id !== head.scenario.id && s.relevant(profile))];
  const [sid, setSid] = useState(check?.startId ?? head.scenario.id);
  const [year, setYear] = useState(check?.year ?? head.year);
  const s = scenarios.find((x) => x.id === sid) ?? head.scenario;
  const r = simulate(m.policy, m.sumInsured, profile, s, { year, room: "private" });
  const city = profile.city ?? "tier2";

  return (
    <Sheet
      onClose={onClose}
      title={
        <div>
          <p className="text-[13px] text-ink-soft">{m.policy.insurer}</p>
          <h2 className="display text-[28px]">{m.policy.name}</h2>
        </div>
      }
    >
      <p className="mt-2 text-[14px] font-medium">Pick a hospital visit</p>
      <div className="no-scrollbar -mx-7 mt-2 flex gap-2 overflow-x-auto px-7 pb-1">
        {scenarios.map((x) => (
          <button key={x.id} onClick={() => setSid(x.id)} aria-pressed={sid === x.id} className={`shrink-0 rounded-full px-4 py-2.5 text-[14px] ${sid === x.id ? "bg-primary font-semibold text-on-primary" : "bg-surface-2"}`}>
            {x.title}
          </button>
        ))}
      </div>
      {!check && (
      <div className="mt-3">
        <Segmented label="When" value={year} onChange={setYear} options={[1, 2, 4].map((y) => ({ value: y, label: YEAR_LABEL[y] }))} />
      </div>
      )}

      {/* The receipt */}
      <div key={`${sid}-${year}`} className="print mt-6 drop-shadow-[0_14px_20px_rgba(20,10,40,0.14)]">
        <div className="receipt-edge bg-[#fbfaf7] px-5 pb-10 pt-6 font-mono text-[12.5px] leading-relaxed text-[#1b1722]">
          <div className="text-center">
            <p className="font-sans text-[15px] font-bold">Your likely hospital bill</p>
            <p className="text-[#6b6577]">
              {CITY_LABEL[city]}, {check ? "if it happens this year" : YEAR_LABEL[year].toLowerCase()}
            </p>
            <div className={`stamp stamp-in mx-auto mt-3 w-fit px-3 py-1 font-sans text-[14px] font-extrabold uppercase ${r.blocked ? "text-[#d23a46]" : r.youPay === 0 ? "text-[#11845a]" : "text-[#a8640c]"}`}>
              {r.blocked ? "Too soon" : r.youPay === 0 ? "Paid in full" : `${Math.round((r.insurerPays / r.bill) * 100)}% paid`}
            </div>
          </div>
          <div className="my-4 border-t border-dashed border-[#1b1722]/25" />
          <Line label={s.title} amount={r.bill} />
          <div className="my-4 border-t border-dashed border-[#1b1722]/25" />
          <p className="mb-1 font-sans text-[12px] font-semibold text-[#6b6577]">What the plan won't pay</p>
          {r.lines.length === 0 && <p className="text-[#11845a]">Nothing. The plan pays every rupee.</p>}
          {r.lines.map((l) => (
            <div key={l.label} className="py-1.5">
              <Line label={l.label} amount={-l.amount} owe />
              <p className="text-[11.5px] text-[#6b6577]">{l.note}</p>
            </div>
          ))}
          <div className="my-4 border-t border-dashed border-[#1b1722]/25" />
          <Line label="Plan pays" amount={r.insurerPays} />
          <div className="mt-3 flex items-end justify-between font-sans">
            <span className="text-[16px] font-bold">You pay</span>
            <Money value={r.youPay} className={`text-[40px] ${r.youPay === 0 ? "text-[#11845a]" : "text-[#d23a46]"}`} />
          </div>
        </div>
      </div>
      <p className="mt-4 text-[12.5px] leading-relaxed text-ink-soft">A guess from usual hospital prices and this plan's rules. The insurance company checks the real bill.</p>

      {onPick && (
      <button onClick={onPick} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-[18px] text-[16px] font-semibold text-on-primary shadow-e2">
        Pick {m.policy.name}
        <Icon name="arrow" size={18} />
      </button>
      )}
    </Sheet>
  );
}

function Line({ label, amount, owe }: { label: string; amount: number; owe?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={owe ? "text-[#d23a46]" : ""}>{label}</span>
      <span className={`shrink-0 tabular-nums ${owe ? "text-[#d23a46]" : ""}`}>
        {amount < 0 ? "−" : ""}
        {inrShort(Math.abs(amount))}
      </span>
    </div>
  );
}
