"use client";

import { useState } from "react";
import type { Claim, Meeting } from "@/lib/types";

function formatDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function MeetingTimeline({ meetings, claims }: { meetings: Meeting[]; claims: Claim[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (meetings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-800 p-6 text-center text-sm text-neutral-500">
        No meetings yet. Load the sample timeline or paste your first transcript below.
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {meetings.map((m, i) => {
        const claimCount = claims.filter((c) => c.meetingId === m.id).length;
        const isOpen = expandedId === m.id;
        return (
          <li key={m.id} className="rounded-xl border border-neutral-800 bg-neutral-900/40">
            <button
              onClick={() => setExpandedId(isOpen ? null : m.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-[11px] font-semibold text-neutral-400">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-neutral-100">{m.title}</p>
                  <p className="text-xs text-neutral-500">
                    {formatDate(m.date)} · {claimCount} claim{claimCount === 1 ? "" : "s"} extracted
                  </p>
                </div>
              </div>
              <span className="text-xs text-neutral-500">{isOpen ? "Hide" : "View"}</span>
            </button>
            {isOpen && (
              <div className="border-t border-neutral-800 px-4 py-3">
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-400">
                  {m.transcript}
                </pre>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
