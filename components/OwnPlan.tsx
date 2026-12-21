"use client";

import { EMPLOYER_POLICY, POLICIES, ownedPolicy } from "@/lib/policies";
import { Icon, Segmented } from "./ui";

export interface Owned {
  policyId: string;
  /** Cover amount in lakh. */
  si: number;
  /** Full years the plan has been held. Waiting times count from the day it was bought. */
  held: number;
}

const HELD = [
  { value: 0, label: "Under 1 yr" },
  { value: 1, label: "1–2 yrs" },
  { value: 2, label: "2–3 yrs" },
  { value: 3, label: "3+ yrs" },
];

/** Which plan you already have, how much cover it gives, and how long you've had it. */
export default function OwnPlan({ owned, onChange, onNext, onBack }: { owned: Owned | null; onChange: (o: Owned) => void; onNext: () => void; onBack: () => void }) {
  const policy = owned ? ownedPolicy(owned.policyId) : undefined;
  const options = [EMPLOYER_POLICY, ...POLICIES];

  return (
    <div className="flex h-full flex-col">
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2">
        <button onClick={onBack} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full bg-surface shadow-e1 ring-1 ring-line">
          <Icon name="arrow" size={16} className="rotate-180" />
        </button>
        <h1 className="display rise mt-6 text-[30px] leading-[1.1]">Which plan do you have?</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">The plans here are examples. Pick the one closest to yours.</p>

        <div className="rise mt-5 space-y-2.5 pt-1">
          {options.map((p) => {
            const on = owned?.policyId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onChange({ policyId: p.id, si: p.siOptions.includes(owned?.si ?? 0) ? owned!.si : p.siOptions[Math.min(1, p.siOptions.length - 1)], held: owned?.held ?? 1 })}
                aria-pressed={on}
                className={`flex w-full items-center justify-between rounded-[22px] px-5 py-3.5 text-left transition-colors ${on ? "bg-surface shadow-e1 ring-2 ring-accent" : "bg-surface ring-1 ring-line"}`}
              >
                <span>
                  <span className="block text-[16px] font-semibold">{p.name}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-soft">{p.id === EMPLOYER_POLICY.id ? "Most people with a job have this" : p.insurer}</span>
                </span>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${on ? "bg-accent text-white" : "ring-1 ring-line"}`}>{on && <Icon name="check" size={14} stroke={2.6} />}</span>
              </button>
            );
          })}
        </div>

        {policy && owned && (
          <>
            <h2 className="title mt-9 text-[20px]">How much cover does it give?</h2>
            <div className="mt-3">
              <Segmented label="Cover" value={owned.si} onChange={(si) => onChange({ ...owned, si })} options={policy.siOptions.map((l) => ({ value: l, label: `₹${l} lakh` }))} />
            </div>
            {policy.id !== EMPLOYER_POLICY.id && (
              <>
                <h2 className="title mt-8 text-[20px]">How long have you had it?</h2>
                <p className="mt-1.5 text-[14px] text-ink-soft">Waiting times count from the day you bought it.</p>
                <div className="mt-3">
                  <Segmented label="Held for" value={owned.held} onChange={(held) => onChange({ ...owned, held })} options={HELD} />
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div className="border-t border-line px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
        <button onClick={onNext} disabled={!owned} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-[18px] text-[16px] font-semibold text-on-primary shadow-e2 transition-opacity disabled:opacity-30">
          {owned ? "Next" : "Pick your plan"}
          {owned && <Icon name="arrow" size={18} />}
        </button>
      </div>
    </div>
  );
}
