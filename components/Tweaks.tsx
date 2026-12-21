"use client";

import { useState } from "react";
import type { Profile } from "@/lib/types";
import { BUDGETS, BigOption, CITIES, Chips, PLANNED } from "./Questions";
import { Icon, Sheet, type IconName } from "./ui";

type Open = "city" | "budget" | "care" | null;

/** City, budget and planned care start as sensible defaults. Change any of them here and the plans update at once. */
export default function Tweaks({ profile, onChange, noBudget }: { profile: Profile; onChange: (p: Profile) => void; noBudget?: boolean }) {
  const [open, setOpen] = useState<Open>(null);
  const set = (patch: Partial<Profile>) => onChange({ ...profile, ...patch });
  const city = CITIES.find((c) => c.id === profile.city)?.label ?? "Big city";
  const budget = BUDGETS.find((b) => b.value === (profile.budget ?? null))?.label ?? "Any budget";
  const planned = [...(profile.upcoming ?? []), ...(profile.planningBaby ? ["baby" as const] : [])];
  const care = planned.length ? PLANNED.filter((x) => planned.includes(x.id)).map((x) => x.label).join(", ") : "Surgery or baby?";
  const careOptions = PLANNED.filter((x) => x.id !== "baby" || profile.cover?.partner);

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2">
        <Pill icon="pin" label={city} onClick={() => setOpen("city")} />
        {!noBudget && <Pill icon="wallet" label={budget} onClick={() => setOpen("budget")} />}
        <Pill icon="bed" label={care} on={planned.length > 0} onClick={() => setOpen("care")} />
      </div>

      {open === "city" && (
        <Sheet onClose={() => setOpen(null)} title={<h2 className="title text-[22px]">Where do you live?</h2>}>
          <p className="mb-4 text-[14px] text-ink-soft">Hospitals cost more in bigger cities.</p>
          <div className="space-y-3">
            {CITIES.map((c) => (
              <BigOption key={c.id} on={(profile.city ?? "metro") === c.id} label={c.label} hint={c.hint} onClick={() => (set({ city: c.id }), setOpen(null))} />
            ))}
          </div>
        </Sheet>
      )}

      {open === "budget" && (
        <Sheet onClose={() => setOpen(null)} title={<h2 className="title text-[22px]">How much can you pay a year?</h2>}>
          <div className="space-y-3">
            {BUDGETS.map((b) => (
              <BigOption key={b.label} on={(profile.budget ?? null) === b.value} label={b.label} onClick={() => (set({ budget: b.value }), setOpen(null))} />
            ))}
          </div>
        </Sheet>
      )}

      {open === "care" && (
        <Sheet onClose={() => setOpen(null)} title={<h2 className="title text-[22px]">Is anyone likely to need this soon?</h2>}>
          <p className="mb-4 text-[14px] text-ink-soft">Plans make you wait for planned surgery and for having a baby.</p>
          <Chips
            options={careOptions}
            selected={planned}
            noneLabel="Nothing planned"
            noneOn={planned.length === 0}
            onNone={() => set({ upcoming: [], planningBaby: false })}
            onToggle={(id) => {
              if (id === "baby") return set({ planningBaby: !profile.planningBaby });
              const cur = profile.upcoming ?? [];
              set({ upcoming: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
            }}
          />
          <button onClick={() => setOpen(null)} className="mt-8 w-full rounded-full bg-primary py-4 text-[15px] font-semibold text-on-primary shadow-e2">
            Done
          </button>
        </Sheet>
      )}
    </>
  );
}

function Pill({ icon, label, on, onClick }: { icon: IconName; label: string; on?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-medium ${on ? "bg-accent-soft text-ink ring-1 ring-accent" : "bg-surface shadow-e1 ring-1 ring-line"}`}>
      <Icon name={icon} size={15} className="text-accent" />
      {label}
      <Icon name="arrow" size={13} className="rotate-90 text-ink-soft" />
    </button>
  );
}
