"use client";

import { useEffect, useMemo, useState } from "react";
import Check from "@/components/Check";
import OwnPlan, { type Owned } from "@/components/OwnPlan";
import PlanBill from "@/components/PlanBill";
import Picked from "@/components/Picked";
import Plans, { shortlist, type PlanGroup } from "@/components/Plans";
import Questions from "@/components/Questions";
import { Icon, Logo, SlicedOrb, ThemeToggle } from "@/components/ui";
import { matchPolicies } from "@/lib/match";
import { ownedPolicy } from "@/lib/policies";
import { conditionHolder } from "@/lib/profile";
import type { Profile } from "@/lib/types";

type Screen = "home" | "own" | "ask" | "plans" | "picked" | "check";
/** Buy: find a new plan. Check: see what a plan you already have would pay. */
type Mode = "buy" | "check";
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
  const [mode, setMode] = useState<Mode>("buy");
  const [owned, setOwned] = useState<Owned | null>(null);
  const [checkBill, setCheckBill] = useState<string | null>(null);

  const done = !!profile.city;
  const groups = useMemo(() => (done && mode === "buy" ? planGroups(profile) : []), [profile, done, mode]);
  const ownPolicy = owned ? ownedPolicy(owned.policyId) : undefined;

  // Answers are saved on this phone, so going home or closing the app never loses them.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
      if (s?.profile?.cover || s?.owned) {
        setProfile(s.profile);
        setPicked(s.picked ?? null);
        setMode(s.mode ?? "buy");
        setOwned(s.owned ?? null);
        setSaved(true);
      }
    } catch {}
    if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!profile.cover && !owned) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ profile, picked, mode, owned }));
    } catch {}
  }, [profile, picked, mode, owned]);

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
    setCheckBill(null);
    setOwned(null);
    setMode("buy");
    setSaved(false);
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    setScreen("home");
  }

  function resume() {
    if (mode === "check") return setScreen(!owned ? "own" : done ? "check" : "ask");
    setScreen(picked ? "picked" : done ? "plans" : "ask");
  }

  function goHome() {
    setBill(null);
    setCheckBill(null);
    setSaved(!!profile.cover || !!owned);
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

      {/* On a laptop the app sits inside an iPhone frame for demos. On a phone the frame disappears. */}
      <div className="relative lg:rounded-[68px] lg:bg-gradient-to-b lg:from-[#3b3a40] lg:via-[#1d1c21] lg:to-[#2b2a30] lg:p-[13px] lg:shadow-[0_40px_80px_-20px_rgba(20,12,40,.45),inset_0_0_0_1.5px_#55545b]">
        <PhoneButtons />
      <div className="relative mx-auto flex h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-canvas lg:mx-0 lg:h-[852px] lg:max-h-[calc(96vh-26px)] lg:w-[393px] lg:rounded-[55px] lg:pb-3 lg:[--ft:56px]">
        <StatusBar />
        <div aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 z-50 hidden h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-ink/85 lg:block" />
        {screen === "home" ? (
          <Landing saved={saved} onStart={() => (restart(), setScreen("ask"))} onCheck={() => (restart(), setMode("check"), setScreen("own"))} onResume={resume} onRestart={restart} />
        ) : (
          <>
            <header className="flex shrink-0 items-center justify-between px-5 pb-3 pt-[max(env(safe-area-inset-top),var(--ft,14px))]">
              <button onClick={goHome} aria-label="Go to home. Your answers are saved." className="-m-1 rounded-full p-1">
                <Logo />
              </button>
              <ThemeToggle />
            </header>
            <main className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              {screen === "own" && <OwnPlan owned={owned} onChange={setOwned} onBack={goHome} onNext={() => setScreen("ask")} />}
              {screen === "ask" && (
                <Questions
                  profile={profile}
                  onChange={setProfile}
                  onBack={mode === "check" ? () => setScreen("own") : goHome}
                  title={mode === "check" ? "Who does your plan cover?" : undefined}
                  cta={mode === "check" ? "Check my plan" : undefined}
                  // City, budget and planned care get defaults here; they can be changed on the plans page.
                  onDone={() => (setProfile({ ...profile, city: profile.city ?? "metro", budget: profile.budget ?? null, upcoming: profile.upcoming ?? [], planningBaby: profile.planningBaby ?? false, priorities: [] }), setScreen(mode === "check" ? "check" : "plans"))}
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
              {screen === "check" && ownPolicy && owned && (
                <Check
                  policy={ownPolicy}
                  owned={owned}
                  profile={profile}
                  onChange={setProfile}
                  onBill={setCheckBill}
                  onEdit={() => setScreen("own")}
                  onSeePlans={() => (setMode("buy"), setScreen("plans"))}
                />
              )}
              {screen === "picked" && pickedMatch && picked && (
                <Picked m={pickedMatch} profile={groups[picked.group].profile} onBack={() => (setPicked(null), setScreen("plans"))} onRestart={restart} />
              )}
            </main>
            {screen === "check" && checkBill && ownPolicy && owned && (
              <PlanBill m={{ policy: ownPolicy, sumInsured: owned.si }} profile={profile} onClose={() => setCheckBill(null)} check={{ year: owned.held + 1, startId: checkBill }} />
            )}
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
    </div>
  );
}

/** iOS status bar and Dynamic Island, shown only inside the laptop phone frame. */
function StatusBar() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-50 hidden h-[50px] items-center justify-between px-[34px] pt-1 text-ink lg:flex">
      <span className="text-[16px] font-semibold tracking-tight">9:41</span>
      <span className="absolute left-1/2 top-[11px] h-[35px] w-[124px] -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-[6px]">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.6c2.3 0 4.4.9 6 2.4l1.2-1.2A10.1 10.1 0 0 0 8 .9 10.1 10.1 0 0 0 .8 3.8L2 5a8.4 8.4 0 0 1 6-2.4zm0 3.3c1.4 0 2.7.5 3.7 1.4l1.2-1.2A7 7 0 0 0 8 4.2a7 7 0 0 0-4.9 1.9l1.2 1.2c1-.9 2.3-1.4 3.7-1.4zm0 3.3c.6 0 1.1.2 1.5.6L8 11.3 6.5 9.8c.4-.4.9-.6 1.5-.6z" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.8" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" /><path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2z" fill="currentColor" opacity=".45" /></svg>
      </span>
    </div>
  );
}

/** The side buttons of the phone frame. */
function PhoneButtons() {
  const btn = "absolute hidden w-[4px] bg-gradient-to-r from-[#2a292e] to-[#4a4950] lg:block";
  return (
    <>
      <span aria-hidden className={`${btn} -left-[3px] top-[120px] h-[30px] rounded-l-[2px]`} />
      <span aria-hidden className={`${btn} -left-[3px] top-[180px] h-[62px] rounded-l-[2px]`} />
      <span aria-hidden className={`${btn} -left-[3px] top-[256px] h-[62px] rounded-l-[2px]`} />
      <span aria-hidden className={`${btn} -right-[3px] top-[210px] h-[96px] rounded-r-[2px]`} />
    </>
  );
}

function Landing({ saved, onStart, onCheck, onResume, onRestart }: { saved: boolean; onStart: () => void; onCheck: () => void; onResume: () => void; onRestart: () => void }) {
  return (
    <div className="no-scrollbar relative flex h-full flex-col overflow-y-auto overflow-x-hidden px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-[max(env(safe-area-inset-top),var(--ft,18px))]">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-20 h-96 w-96 rounded-full opacity-50 blur-3xl breathe" style={{ background: "radial-gradient(circle, #f49ac1, #ffc6a8 45%, transparent 70%)" }} />
      <div className="relative flex items-center justify-between">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="relative mt-6 flex justify-center text-ink">
        <SlicedOrb size={150} />
      </div>
      <h1 className="display relative mt-6 text-[clamp(32px,10.4vw,40px)]">Insurance that pays the hospital bill.</h1>
      <p className="relative mt-3 max-w-[30ch] text-[17px] leading-relaxed text-ink-soft">See what a plan would really pay if someone in your family goes to hospital.</p>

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
            Find a plan
            <Icon name="arrow" size={18} />
          </button>
        )}
        <button onClick={onCheck} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-surface py-[16px] text-[15.5px] font-semibold shadow-e1 ring-1 ring-line">
          I have a plan. Check what it pays
        </button>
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
