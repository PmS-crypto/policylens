"use client";

import { useEffect, useMemo, useState } from "react";
import PlanBill from "@/components/PlanBill";
import Picked from "@/components/Picked";
import Plans, { shortlist, type PlanGroup } from "@/components/Plans";
import Questions from "@/components/Questions";
import { Icon, Logo, SlicedOrb, ThemeToggle } from "@/components/ui";
import { matchPolicies } from "@/lib/match";
import { conditionHolder } from "@/lib/profile";
import type { Profile } from "@/lib/types";

type Screen = "home" | "ask" | "plans" | "picked";
type Pick = { group: number; policyId: string };

const SAVE_KEY = "pl-v3";

/**
 * Plans for this family. If no single plan takes everyone (usually because parents are much older),
 * split into a plan for the parents and one for everyone else.
 */
function planGroups(p: Profile): PlanGroup[] {
  const all = matchPolicies(p).matches;
  const c = p.cover;
  if (all.length || !c?.parents || !(c.self || c.partner || c.kids)) return [{ profile: p, matches: all }];
  const parentsHaveIllness = conditionHolder(p) === "parent";
  const parents: Profile = { ...p, cover: { self: false, partner: false, kids: false, parents: true }, conditions: parentsHaveIllness ? p.conditions : [], planningBaby: false };
  const rest: Profile = { ...p, cover: { ...c, parents: false }, conditions: parentsHaveIllness ? [] : p.conditions, upcoming: [] };
  const who = p.parentWho === "dad" ? "your dad" : p.parentWho === "mum" ? "your mum" : "your parents";
  return [
    { title: `For ${who}`, profile: parents, matches: matchPolicies(parents).matches },
    { title: c.self && !c.partner && !c.kids ? "For you" : "For the rest of you", profile: rest, matches: matchPolicies(rest).matches },
  ];
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [profile, setProfile] = useState<Profile>({});
  const [bill, setBill] = useState<Pick | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const done = !!profile.city;
  const groups = useMemo(() => (done ? planGroups(profile) : []), [profile, done]);

  // Answers are saved on this phone, so going home or closing the app never loses them.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
      if (s?.profile?.cover) {
        setProfile(s.profile);
        setPicked(s.picked ?? null);
        setSaved(true);
      }
    } catch {}
    if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!profile.cover) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ profile, picked }));
    } catch {}
  }, [profile, picked]);

  // The AI's short "why it fits you" note for each plan shown. Every number in it is checked on the server.
  useEffect(() => {
    if (!groups.length) return;
    setNotes({});
    groups.forEach((g, gi) => {
      const ids = shortlist(g).map((m) => m.policy.id);
      if (!ids.length) return;
      fetch("/api/explain", { method: "POST", body: JSON.stringify({ profile: g.profile, ids }) })
        .then((r) => r.json())
        .then((d: { notes: { policyId: string; note: string }[] }) => setNotes((n) => ({ ...n, ...Object.fromEntries(d.notes.map((x) => [`${gi}:${x.policyId}`, x.note])) })))
        .catch(() => {});
    });
  }, [groups]);

  function restart() {
    setProfile({});
    setPicked(null);
    setBill(null);
    setSaved(false);
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    setScreen("home");
  }

  function resume() {
    setScreen(picked ? "picked" : done ? "plans" : "ask");
  }

  function goHome() {
    setBill(null);
    setSaved(!!profile.cover);
    setScreen("home");
  }

  const matchFor = (p: Pick | null) => (p ? groups[p.group]?.matches.find((m) => m.policy.id === p.policyId) : undefined);
  const billMatch = matchFor(bill);
  const pickedMatch = matchFor(picked);

  return (
    <div className="relative min-h-dvh overflow-hidden lg:flex lg:items-center lg:justify-center lg:gap-24 lg:p-6">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[900px] w-[900px] -translate-x-1/4 -translate-y-1/2 rounded-full opacity-40 blur-3xl lg:block breathe" style={{ background: "radial-gradient(circle at 40% 40%, #b7a6ff, #f49ac1 40%, #ffc6a8 60%, transparent 70%)" }} />
      <aside className="relative hidden max-w-sm lg:block">
        <Logo />
        <p className="display mt-10 text-[56px]">Insurance that pays the hospital bill.</p>
        <p className="mt-6 max-w-[34ch] text-[16px] leading-relaxed text-ink-soft">PolicyLens is made for your phone. Open it there and add it to your home screen.</p>
      </aside>

      <div className="relative mx-auto flex h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-canvas lg:mx-0 lg:h-[900px] lg:max-h-[94vh] lg:rounded-[56px] lg:shadow-e3 lg:ring-[10px] lg:ring-[#15121c]">
        {screen === "home" ? (
          <Landing saved={saved} onStart={() => (restart(), setScreen("ask"))} onResume={resume} onRestart={restart} />
        ) : (
          <>
            <header className="flex shrink-0 items-center justify-between px-5 pb-3 pt-[max(env(safe-area-inset-top),14px)]">
              <button onClick={goHome} aria-label="Go to home. Your answers are saved." className="-m-1 rounded-full p-1">
                <Logo />
              </button>
              <ThemeToggle />
            </header>
            <main className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              {screen === "ask" && (
                <Questions
                  profile={profile}
                  onChange={setProfile}
                  onBack={goHome}
                  // City, budget and planned care get defaults here; they can be changed on the plans page.
                  onDone={() => (setProfile({ ...profile, city: profile.city ?? "metro", budget: profile.budget ?? null, upcoming: profile.upcoming ?? [], planningBaby: profile.planningBaby ?? false, priorities: [] }), setScreen("plans"))}
                />
              )}
              {screen === "plans" && (
                <Plans
                  groups={groups}
                  notes={notes}
                  profile={profile}
                  onChange={setProfile}
                  onBill={(group, policyId) => setBill({ group, policyId })}
                  onPick={(group, policyId) => (setBill(null), setPicked({ group, policyId }), setScreen("picked"))}
                  onRestart={restart}
                />
              )}
              {screen === "picked" && pickedMatch && picked && (
                <Picked m={pickedMatch} profile={groups[picked.group].profile} onBack={() => (setPicked(null), setScreen("plans"))} onRestart={restart} />
              )}
            </main>
            {billMatch && bill && (
              <PlanBill
                m={billMatch}
                profile={groups[bill.group].profile}
                onClose={() => setBill(null)}
                onPick={() => (setBill(null), setPicked(bill), setScreen("picked"))}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Landing({ saved, onStart, onResume, onRestart }: { saved: boolean; onStart: () => void; onResume: () => void; onRestart: () => void }) {
  return (
    <div className="no-scrollbar relative flex h-full flex-col overflow-y-auto overflow-x-hidden px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-[max(env(safe-area-inset-top),18px)]">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-20 h-96 w-96 rounded-full opacity-50 blur-3xl breathe" style={{ background: "radial-gradient(circle, #f49ac1, #ffc6a8 45%, transparent 70%)" }} />
      <div className="relative flex items-center justify-between">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="relative mt-6 flex justify-center text-ink">
        <SlicedOrb size={150} />
      </div>
      <h1 className="display relative mt-6 text-[clamp(32px,10.4vw,40px)]">Insurance that pays the hospital bill.</h1>
      <p className="relative mt-3 max-w-[30ch] text-[17px] leading-relaxed text-ink-soft">Tell us who to cover. See which plans pay the most if someone gets sick.</p>

      <div className="relative mt-auto pt-10">
        {saved ? (
          <div className="rounded-[28px] bg-accent-soft p-5">
            <p className="title text-[17px]">Welcome back</p>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">Your answers are saved.</p>
            <div className="mt-4 flex items-center gap-4">
              <button onClick={onResume} className="flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold text-on-primary shadow-e1">
                Continue
                <Icon name="arrow" size={16} />
              </button>
              <button onClick={onRestart} className="text-[14px] font-semibold text-ink-soft">
                Start over
              </button>
            </div>
          </div>
        ) : (
          <button onClick={onStart} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-[18px] text-[16px] font-semibold text-on-primary shadow-e2">
            Get started
            <Icon name="arrow" size={18} />
          </button>
        )}
        <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[12.5px] text-ink-soft">
          <li className="flex items-center gap-1.5">
            <Icon name="clock" size={14} className="text-accent" />
            Takes a minute
          </li>
          <li className="flex items-center gap-1.5">
            <Icon name="phoneOff" size={14} className="text-accent" />
            No phone number
          </li>
          <li className="flex items-center gap-1.5">
            <Icon name="lock" size={14} className="text-accent" />
            Stays on your phone
          </li>
        </ul>
      </div>
    </div>
  );
}
