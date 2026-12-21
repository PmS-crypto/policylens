# PolicyLens

An app that shows how much each health insurance plan would really pay when someone in your family goes to hospital.

Plans look the same on paper. You only learn what they won't pay when the bill arrives. PolicyLens runs likely hospital bills through each plan's rules before you buy.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

The AI note on each plan is optional. Without a key, a plain template is used. To turn it on, create `.env.local` with one key:

```
SARVAM_API_KEY=...         # Sarvam AI (sarvam-105b-conversations)
ANTHROPIC_API_KEY=...      # Claude
OPENAI_API_KEY=...         # OpenAI
```

## The flow

| Screen | What happens | Where |
|---|---|---|
| Home | One line on what it does. Find a plan, or check a plan you already have. Saved answers show a Continue card. | `app/page.tsx` |
| One question screen | Who's covered and their ages, and whether anyone has an illness. That's all the answer really depends on. | `components/Questions.tsx` |
| Your 3 plans | City, budget and any planned surgery or baby start as defaults (big city, any budget, nothing planned) and sit as chips at the top; change one and the plans update at once (`components/Tweaks.tsx`). Each plan leads with what it pays on your family's likeliest hospital bill, then its yearly cost, an AI note, and its two best points and the main thing to watch. If no plan takes everyone, parents get their own plan. | `components/Plans.tsx` |
| The bill | One plan's bill line by line: what the plan won't pay and why, and what's left for you. Change the hospital visit and the year. | `components/PlanBill.tsx` |
| Picked | Four things to do before you pay. | `components/Picked.tsx` |
| Check my plan | For people who already have cover. Pick your plan (or cover from your job), its cover amount and how long you've had it, then who it covers. See what it pays on each likely hospital bill, where it falls short, and whether a new plan would pay more once both plans' waiting times are over. | `components/OwnPlan.tsx`, `components/Check.tsx` |

## How it works

- `lib/match.ts` checks who each plan accepts, prices it, and ranks it. The family's likeliest hospital bill counts most.
- `lib/simulate.ts` runs a hospital bill through a plan's rules: waiting times, room limits, your share of the bill, limits on surgeries, and gloves, masks and needles.
- `lib/policies.ts` holds 6 example plans, modelled on typical Indian plan wording.
- `app/api/explain` asks the AI for a short note per plan. Every number in the note is checked against the engine's facts (`lib/verify.ts`); if one can't be traced, a plain template is used instead.

The ranking and the maths are plain code. The AI only explains.

## Notes

- Answers are saved in the browser on that phone. Tap PolicyLens at the top to go home.
- It's a mobile web app: on a phone, use Add to Home Screen. On a laptop it shows inside an iPhone frame, with a status bar and Dynamic Island.
- Light by default, with a dark mode toggle.
- Plans and prices are examples. The insurer's own documents always win.
