"use client";

import { CONDITION_LABEL } from "@/lib/profile";
import type { Match, Profile } from "@/lib/types";
import { Icon, Money } from "./ui";

/** After picking: the few things to do before paying, so the plan actually pays later. */
export default function Picked({ m, profile, onBack, onRestart }: { m: Match; profile: Profile; onBack: () => void; onRestart: () => void }) {
  const illnesses = (profile.conditions ?? []).map((c) => CONDITION_LABEL[c]);
  const steps = [
    {
      title: "Tell the truth on the form",
      body: illnesses.length ? `Write down ${illnesses.join(" and ")}. If you hide an illness, the plan can refuse to pay.` : "Write down every illness and any tobacco use. If you hide one, the plan can refuse to pay.",
    },
    { title: "Check your hospital", body: "Ask if your usual hospital lets you skip paying first with this plan." },
    { title: "The wait starts the day you buy", body: "Every waiting time counts from the day you pay. Buying later pushes them later." },
    { title: "You can change your mind", body: "You get 30 days to cancel and get your money back." },
  ];

  return (
    <div className="px-6 pb-12 pt-2">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-paid-soft text-paid">
        <Icon name="check" size={24} stroke={2.4} />
      </span>
      <h1 className="display mt-5 text-[32px] leading-[1.05]">You picked {m.policy.name}</h1>
      <div className="mt-5 flex gap-8">
        <div>
          <Money value={m.premium} className="text-[26px]" />
          <p className="mt-1 text-[12.5px] text-ink-soft">a year</p>
        </div>
        <div>
          <span className="money text-[26px]">₹{m.sumInsured}L</span>
          <p className="mt-1 text-[12.5px] text-ink-soft">cover</p>
        </div>
      </div>

      <h2 className="title mt-10 text-[20px]">Before you pay</h2>
      <ol className="mt-4 space-y-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="money grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[15px] text-accent">{i + 1}</span>
            <div>
              <p className="text-[15.5px] font-semibold leading-snug">{s.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 space-y-3">
        <button onClick={onBack} className="w-full rounded-full py-4 text-[15px] font-semibold ring-1 ring-line">
          Back to my plans
        </button>
        <button onClick={onRestart} className="w-full py-2 text-[14px] font-semibold text-ink-soft">
          Start over
        </button>
      </div>
      <p className="mt-6 text-[12.5px] leading-relaxed text-ink-soft">PolicyLens explains plan rules to help you choose. It isn't advice or a promise that a plan will pay. Plans and prices here are examples.</p>
    </div>
  );
}
