"use client";

import type { Condition, CityTier, PlannedCare, Profile } from "@/lib/types";
import { Icon } from "./ui";

export const QUESTION_COUNT = 5;

const ILLNESSES: { id: Condition; label: string }[] = [
  { id: "diabetes", label: "Diabetes" },
  { id: "bp", label: "High BP" },
  { id: "heart", label: "Heart problem" },
  { id: "thyroid", label: "Thyroid" },
  { id: "asthma", label: "Asthma" },
];

const PLANNED: { id: PlannedCare | "baby"; label: string }[] = [
  { id: "cataract", label: "Eye surgery" },
  { id: "joint", label: "New knee or hip" },
  { id: "heart", label: "Heart surgery" },
  { id: "baby", label: "Having a baby" },
];

const CITIES: { id: CityTier; label: string; hint: string }[] = [
  { id: "metro", label: "Big city", hint: "Like Mumbai, Delhi or Bengaluru" },
  { id: "tier2", label: "Mid-size city", hint: "Like Jaipur, Indore or Kochi" },
  { id: "tier3", label: "Small town", hint: "Anywhere smaller" },
];

const BUDGETS: { value: number | null; label: string }[] = [
  { value: 15000, label: "Up to ₹15,000" },
  { value: 30000, label: "Up to ₹30,000" },
  { value: 50000, label: "Up to ₹50,000" },
  { value: 100000, label: "Up to ₹1,00,000" },
  { value: null, label: "Not sure" },
];

const TITLES = [
  "Who do you want to cover?",
  "Does anyone already have an illness?",
  "Is anyone likely to need hospital care soon?",
  "Where do you live?",
  "How much can you pay a year?",
];

const HINTS = [
  "Plans cost more and pay differently as people get older.",
  "Plans make you wait before they pay for these. This stays on your phone.",
  "Plans make you wait for planned surgery and for having a baby.",
  "Hospitals cost more in bigger cities.",
  "We'll still show a good plan if nothing fits.",
];

/** One question per screen. Taps answer it; the answers build the profile the engine ranks plans on. */
export default function Questions({ step, profile, onChange, onNext, onBack }: { step: number; profile: Profile; onChange: (p: Profile) => void; onNext: () => void; onBack: () => void }) {
  const cover = profile.cover ?? { self: false, partner: false, kids: false, parents: false };
  const set = (patch: Partial<Profile>) => onChange({ ...profile, ...patch });
  const anyone = cover.self || cover.partner || cover.kids || cover.parents;

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-2">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Back" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface shadow-e1 ring-1 ring-line">
            <Icon name="arrow" size={16} className="rotate-180" />
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${((step + 1) / QUESTION_COUNT) * 100}%` }} />
          </div>
          <span className="text-[13px] tabular-nums text-ink-soft">
            {step + 1} of {QUESTION_COUNT}
          </span>
        </div>
        <h1 key={step} className="display rise mt-8 text-[30px] leading-[1.1]">
          {TITLES[step]}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{HINTS[step]}</p>
      </div>

      <div key={`a${step}`} className="rise no-scrollbar mt-5 min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1">
        {step === 0 && (
          <div className="space-y-3">
            <Person on={cover.self} label="Me" onToggle={() => set({ cover: { ...cover, self: !cover.self }, selfAge: profile.selfAge ?? 30 })}>
              <Age value={profile.selfAge ?? 30} min={18} max={80} onChange={(v) => set({ selfAge: v })} />
            </Person>
            <Person on={cover.partner} label="My partner" onToggle={() => set({ cover: { ...cover, partner: !cover.partner }, partnerAge: profile.partnerAge ?? profile.selfAge ?? 30 })}>
              <Age value={profile.partnerAge ?? 30} min={18} max={80} onChange={(v) => set({ partnerAge: v })} />
            </Person>
            <Person on={cover.kids} label="My kids" onToggle={() => set({ cover: { ...cover, kids: !cover.kids }, kidsCount: profile.kidsCount ?? 1 })}>
              <Stepper label="How many" value={profile.kidsCount ?? 1} min={1} max={4} onChange={(v) => set({ kidsCount: v })} />
            </Person>
            <Person on={cover.parents} label="Mum or Dad" onToggle={() => set({ cover: { ...cover, parents: !cover.parents }, parentAge: profile.parentAge ?? 60, parentWho: profile.parentWho ?? "both" })}>
              <div className="space-y-3">
                <Choice
                  value={profile.parentWho ?? "both"}
                  options={[
                    { value: "mum", label: "Mum" },
                    { value: "dad", label: "Dad" },
                    { value: "both", label: "Both" },
                  ]}
                  onChange={(v) => set({ parentWho: v })}
                />
                <Age label={profile.parentWho === "both" || !profile.parentWho ? "Older one's age" : "Age"} value={profile.parentAge ?? 60} min={40} max={90} onChange={(v) => set({ parentAge: v })} />
              </div>
            </Person>
          </div>
        )}

        {step === 1 && (
          <>
            <Chips
              options={ILLNESSES}
              selected={profile.conditions ?? []}
              noneLabel="No one"
              noneOn={profile.conditions?.length === 0}
              onNone={() => set({ conditions: [], conditionWho: undefined })}
              onToggle={(id) => {
                const cur = profile.conditions ?? [];
                set({ conditions: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
              }}
            />
            {!!profile.conditions?.length && cover.parents && (cover.self || cover.partner) && (
              <div className="mt-6">
                <p className="mb-2 text-[14px] font-medium">Who has it?</p>
                <Choice
                  value={profile.conditionWho ?? "parent"}
                  options={[
                    { value: "parent", label: profile.parentWho === "dad" ? "Dad" : profile.parentWho === "mum" ? "Mum" : "Mum or Dad" },
                    ...(cover.self ? [{ value: "self" as const, label: "Me" }] : []),
                    ...(cover.partner ? [{ value: "partner" as const, label: "My partner" }] : []),
                  ]}
                  onChange={(v) => set({ conditionWho: v })}
                />
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <Chips
            options={PLANNED.filter((x) => x.id !== "baby" || cover.partner)}
            selected={[...(profile.upcoming ?? []), ...(profile.planningBaby ? ["baby" as const] : [])]}
            noneLabel="Nothing planned"
            noneOn={profile.upcoming?.length === 0 && !profile.planningBaby}
            onNone={() => set({ upcoming: [], planningBaby: false })}
            onToggle={(id) => {
              if (id === "baby") return set({ planningBaby: !profile.planningBaby, upcoming: profile.upcoming ?? [] });
              const cur = profile.upcoming ?? [];
              set({ upcoming: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id], planningBaby: profile.planningBaby ?? false });
            }}
          />
        )}

        {step === 3 && (
          <div className="space-y-3">
            {CITIES.map((c) => (
              <BigOption key={c.id} on={profile.city === c.id} label={c.label} hint={c.hint} onClick={() => (set({ city: c.id }), onNext())} />
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            {BUDGETS.map((b) => (
              <BigOption key={b.label} on={profile.budget === b.value && profile.budget !== undefined} label={b.label} onClick={() => (set({ budget: b.value, priorities: [] }), onNext())} />
            ))}
          </div>
        )}
      </div>

      {step <= 2 && (
        <div className="px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-2">
          <button
            onClick={onNext}
            disabled={step === 0 ? !anyone : step === 1 ? profile.conditions === undefined : profile.upcoming === undefined}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-[18px] text-[16px] font-semibold text-on-primary shadow-e2 transition-opacity disabled:opacity-30"
          >
            Next
            <Icon name="arrow" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

function Person({ on, label, onToggle, children }: { on: boolean; label: string; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className={`rounded-[24px] transition-colors ${on ? "bg-surface shadow-e1 ring-2 ring-accent" : "bg-surface ring-1 ring-line"}`}>
      <button onClick={onToggle} aria-pressed={on} className="flex w-full items-center justify-between px-5 py-4 text-left">
        <span className="text-[16px] font-semibold">{label}</span>
        <span className={`grid h-6 w-6 place-items-center rounded-full ${on ? "bg-accent text-white" : "ring-1 ring-line"}`}>{on && <Icon name="check" size={14} stroke={2.6} />}</span>
      </button>
      {on && <div className="px-5 pb-4">{children}</div>}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[14px] text-ink-soft">{label}</span>
      <div className="flex items-center gap-1 rounded-full bg-surface-2 p-1">
        <button aria-label={`${label}: less`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className="grid h-9 w-9 place-items-center rounded-full text-[18px] font-semibold disabled:opacity-30">
          −
        </button>
        <span className="money w-9 text-center text-[16px] font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <button aria-label={`${label}: more`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="grid h-9 w-9 place-items-center rounded-full text-[18px] font-semibold disabled:opacity-30">
          +
        </button>
      </div>
    </div>
  );
}

const Age = (props: { label?: string; value: number; min: number; max: number; onChange: (v: number) => void }) => <Stepper {...props} label={props.label ?? "Age"} />;

function Choice<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-surface-2 p-1" role="group">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value} className={`flex-1 rounded-full px-2 py-2.5 text-[14px] transition-all ${value === o.value ? "bg-surface font-semibold shadow-e1" : "text-ink-soft"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Chips<T extends string>({ options, selected, noneLabel, noneOn, onNone, onToggle }: { options: { id: T; label: string }[]; selected: T[]; noneLabel: string; noneOn: boolean; onNone: () => void; onToggle: (id: T) => void }) {
  const chip = (on: boolean) => `rounded-full px-5 py-3.5 text-[15px] transition-colors ${on ? "bg-primary font-semibold text-on-primary shadow-e2" : "bg-surface shadow-e1 ring-1 ring-line"}`;
  return (
    <div className="flex flex-wrap gap-2.5">
      <button onClick={onNone} aria-pressed={noneOn} className={chip(noneOn)}>
        {noneLabel}
      </button>
      {options.map((o) => (
        <button key={o.id} onClick={() => onToggle(o.id)} aria-pressed={selected.includes(o.id)} className={chip(selected.includes(o.id))}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function BigOption({ on, label, hint, onClick }: { on: boolean; label: string; hint?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`flex w-full items-center justify-between rounded-[24px] px-5 py-4 text-left transition-colors ${on ? "bg-surface shadow-e1 ring-2 ring-accent" : "bg-surface ring-1 ring-line"}`}>
      <span>
        <span className="block text-[16px] font-semibold">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] text-ink-soft">{hint}</span>}
      </span>
      <Icon name="arrow" size={16} className="text-ink-soft" />
    </button>
  );
}
