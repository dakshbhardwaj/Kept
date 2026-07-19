# Kept

**The AI that remembers what your team actually said — across every meeting, not just the last one.**

Built for the OpenAI × NamasteDev Codex Hackathon.

**Live:** [kept-lime.vercel.app](https://kept-lime.vercel.app/) · **Repo:** [github.com/dakshbhardwaj/Kept](https://github.com/dakshbhardwaj/Kept)

## The problem

Someone commits to something in a meeting, and three weeks later nobody remembers it happened. Or someone confidently says something this week that contradicts what they said last week, and it slides by because nobody has the full history in their head. Meeting notes and AI summarizers only ever look at one meeting at a time — nothing holds the thread across meetings.

## What Kept does

Kept reads your meeting transcripts one at a time and keeps a persistent **claim ledger** across all of them. Each time a new transcript comes in, it re-checks your entire history and surfaces:

- **Broken promises** — commitments whose deadline has clearly passed with no confirmation they were ever done, and nobody brought it up again.
- **Contradictions** — two statements, possibly weeks apart, that cannot both be true.
- **Still open** — commitments that are pending but not yet overdue, so nothing falls through the cracks silently.
- **Kept promises** — commitments a later meeting confirms actually got done.

Every finding comes with **receipts**: the exact quote and date it's drawn from.

There's also **Ask Kept**, a chat box that answers questions grounded in the claim ledger ("what did we decide about billing?") and always says which meeting it's pulling from.

## Why this is an agent, not a wrapper

It's a two-step pipeline with persistent memory:

1. **Extraction** — a structured-output call reads the newest transcript and pulls out atomic claims (commitments, status updates, decisions), each with a type, owner, deadline, topic, and verbatim quote.
2. **Cross-reference** — a second call gets handed the **entire claim ledger** (every claim from every prior meeting, in order) and reasons about how claims relate, even weeks apart. This is the step that catches a contradiction between meeting 2 and meeting 5, or a promise from meeting 1 nobody followed up on.

Findings get recomputed against the full history on every new meeting, so the picture stays current as more meetings come in — closer to how someone who sat in on every meeting would reason about it.

## Try it

Click **"Load sample timeline"** on first load. It seeds four weekly sync transcripts with a deliberate broken promise, a genuine contradiction, an aging open item, and a promise that actually got kept — so you can see the full range of findings immediately. Then paste your own transcript to watch it get folded into the same ledger.

## Tech stack

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS** — single deployable app, server API routes.
- **OpenAI API** (`gpt-4o` by default, configurable via `OPENAI_MODEL`) with **structured outputs** (`response_format: json_schema`, `strict: true`) for reliable, typed extraction and findings — no fragile prompt-parsing.
- **State**: persisted client-side (`localStorage`) for a zero-config demo. The claim/finding data model (`src/lib/types.ts`) is storage-agnostic — swapping in Postgres/Supabase is a matter of replacing `src/lib/store.tsx`'s read/write calls, nothing else changes.
- **Deploy**: Vercel (or any Node host that supports Next.js API routes).

## Project structure

```
src/
  app/
    api/analyze/route.ts   # orchestrates extraction + cross-reference for a new meeting
    api/ask/route.ts       # grounded Q&A over the ledger
    page.tsx               # dashboard UI
    layout.tsx
  components/               # Header, MeetingTimeline, FindingCard, AddMeetingForm, AskKeptPanel, Badge
  lib/
    openai.ts               # the two-step agent: extractClaims(), detectFindings(), askKept()
    store.tsx                # client state + localStorage persistence
    sampleData.ts            # seed transcripts with baked-in scenarios (dates computed relative to "today")
    types.ts                 # Claim / Finding / Meeting domain types
```

## Running locally

```bash
npm install
cp .env.example .env.local   # add your OPENAI_API_KEY
npm run dev
```

Open http://localhost:3000.

## Deploying

1. Push this repo to GitHub.
2. Import it in [Vercel](https://vercel.com/new).
3. Add the `OPENAI_API_KEY` environment variable (and optionally `OPENAI_MODEL`) in the Vercel project settings.
4. Deploy. No other configuration needed — it's a standard Next.js app.

## What's intentionally out of scope for the MVP

- Multi-user auth / team accounts — this is a single-ledger demo; state lives in the browser.
- A real database — swappable later, not needed to prove the core agent behavior.
- Audio transcription — Kept takes transcript **text** as input; wiring up a transcription service (Whisper, etc.) upstream is a natural next step.
