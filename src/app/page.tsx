"use client";

import { useMemo } from "react";
import { useKept } from "@/lib/store";
import { Header } from "@/components/Header";
import { FindingCard } from "@/components/FindingCard";
import { MeetingTimeline } from "@/components/MeetingTimeline";
import { AddMeetingForm } from "@/components/AddMeetingForm";
import { AskKeptPanel } from "@/components/AskKeptPanel";
import type { FindingType } from "@/lib/types";

const SECTIONS: { type: FindingType; heading: string }[] = [
  { type: "broken_promise", heading: "Broken promises" },
  { type: "contradiction", heading: "Contradictions" },
  { type: "open_commitment", heading: "Still open" },
  { type: "kept_promise", heading: "Kept promises" },
];

function StatCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4">
      <p className={`text-2xl font-semibold ${tone}`}>{value}</p>
      <p className="mt-0.5 text-xs text-neutral-500">{label}</p>
    </div>
  );
}

export default function Home() {
  const { state, error, loading, clearError } = useKept();

  const counts = useMemo(() => {
    const c: Record<FindingType, number> = {
      broken_promise: 0,
      contradiction: 0,
      open_commitment: 0,
      kept_promise: 0,
    };
    for (const f of state.findings) c[f.type]++;
    return c;
  }, [state.findings]);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 space-y-8">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{error}</span>
            <button onClick={clearError} className="text-red-400 hover:text-red-200">
              ✕
            </button>
          </div>
        )}

        {state.meetings.length === 0 && !loading && (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-8 text-center">
            <p className="text-lg font-medium text-neutral-100">No history yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
              Load the sample timeline to see Kept catch a broken promise, a contradiction, and an
              aging open item across four weekly syncs — or paste your own transcripts below.
            </p>
          </div>
        )}

        {loading && state.meetings.length === 0 && (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-8 text-center text-sm text-neutral-400">
            Analyzing meetings and cross-referencing history…
          </div>
        )}

        {state.findings.length > 0 && (
          <section>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Broken promises" value={counts.broken_promise} tone="text-red-300" />
              <StatCard label="Contradictions" value={counts.contradiction} tone="text-amber-300" />
              <StatCard label="Still open" value={counts.open_commitment} tone="text-sky-300" />
              <StatCard label="Kept" value={counts.kept_promise} tone="text-emerald-300" />
            </div>
          </section>
        )}

        {state.findings.length > 0 && (
          <section className="space-y-6">
            {SECTIONS.map((section) => {
              const items = state.findings.filter((f) => f.type === section.type);
              if (items.length === 0) return null;
              return (
                <div key={section.type}>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-400">
                    {section.heading} ({items.length})
                  </h2>
                  <div className="space-y-3">
                    {items
                      .sort((a, b) => {
                        const order = { high: 0, medium: 1, low: 2 } as const;
                        return order[a.severity] - order[b.severity];
                      })
                      .map((f) => (
                        <FindingCard key={f.id} finding={f} claims={state.claims} />
                      ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-400">
            Meeting timeline
          </h2>
          <MeetingTimeline meetings={state.meetings} claims={state.claims} />
        </section>

        <section>
          <AddMeetingForm />
        </section>

        <section>
          <AskKeptPanel />
        </section>
      </main>

      <footer className="border-t border-neutral-900 px-6 py-6 text-center text-xs text-neutral-600">
        Built for the OpenAI × NamasteDev Codex Hackathon.
      </footer>
    </div>
  );
}
