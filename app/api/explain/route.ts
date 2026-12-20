import { langNote, llm } from "@/lib/ai";
import { verifyNumbers } from "@/lib/verify";
import { matchPolicies } from "@/lib/match";
import { CONDITION_LABEL, PRIORITY_LABEL, conditionHolder, coverSummary, effectivePriorities } from "@/lib/profile";
import type { Profile } from "@/lib/types";

const SYSTEM = `You write the "Why this fits you" note for a health insurance recommendation in India.
Use ONLY the facts given. Speak directly to the user ("you"). 2–3 sentences, max 60 words.
First sentence: connect the policy to what they told us. Last sentence: the single most important trade-off, honestly.
No hype, no guarantees, no markdown.
The user is the person buying. Say "your" illness only if the user has it; otherwise name who has it (e.g. "your dad's diabetes"). Never mention an illness nobody has.`;

export async function POST(req: Request) {
  const { profile, ids } = (await req.json()) as { profile: Profile; ids?: string[] };
  const { matches } = matchPolicies(profile);
  // Explain exactly the plans the screen shows; fall back to the top 3.
  const top = ids?.length ? ids.map((id) => matches.find((m) => m.policy.id === id)).filter((m) => !!m) : matches.slice(0, 3);
  const pri = effectivePriorities(profile).map((p) => PRIORITY_LABEL[p]);

  const notes = await Promise.all(
    top.map(async (m) => {
      const good = m.reasons.filter((r) => r.kind === "good");
      const bad = m.reasons.filter((r) => r.kind !== "good");
      const facts = `User: covering ${coverSummary(profile)}; illnesses ${(profile.conditions ?? []).map((c) => CONDITION_LABEL[c]).join(", ") || "none"}${profile.conditions?.length ? ` (${holder(profile)} has it)` : ""}; priorities ${pri.join(", ") || "none stated"}.
Policy: ${m.policy.insurer} ${m.policy.name}, ₹${m.sumInsured}L cover, est. ₹${m.premium}/yr, label "${m.label}".
Strengths: ${good.map((r) => `${r.title} (${r.detail})`).join("; ") || "none"}.
Trade-offs: ${bad.map((r) => `${r.title} (${r.detail})`).join("; ") || "none"}.`;
      let ai = await llm(SYSTEM + langNote(), facts, 250);
      // Every number in the note must come from the facts above; otherwise use the plain template.
      if (ai && !verifyNumbers(ai, [facts]).ok) {
        console.warn("[explain] unverifiable numbers:", verifyNumbers(ai, [facts]).unsupported);
        ai = null;
      }
      return { policyId: m.policy.id, note: ai?.trim() || fallback(profile, pri, good.map((r) => r.title), bad[0]?.title), source: ai ? "ai" : "rules", checked: true };
    }),
  );
  return Response.json({ notes });
}

function fallback(p: Profile, pri: string[], good: string[], tradeoff?: string) {
  const asked = pri.length ? `You told us ${pri.slice(0, 2).join(" and ").toLowerCase()} matter most.` : `You're covering ${coverSummary(p).toLowerCase()}.`;
  const why = good.length ? ` This plan delivers on that: ${good.slice(0, 2).map(lc).join(", ")}.` : "";
  const trade = tradeoff ? ` The trade-off to accept: ${lc(tradeoff)}.` : " We found no major trade-off for your situation.";
  return asked + why + trade;
}

// Lower-case only the leading word so names like "Diabetes" or "BP" keep their case.
const lc = (s: string) => (/^(No|Fits|Cover|Single|Room|Maternity|Consumables|Hidden|Lowest)\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** Who has the illness, in the words the note should use. */
function holder(p: Profile) {
  if (conditionHolder(p) === "parent") return p.parentWho === "dad" ? "Dad" : p.parentWho === "mum" ? "Mum" : "a parent";
  return p.conditionWho === "partner" ? "the partner" : "the user";
}
