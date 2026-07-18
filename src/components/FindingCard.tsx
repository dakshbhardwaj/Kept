"use client";

import { useState } from "react";
import type { Claim, Finding } from "@/lib/types";
import { FindingTypeBadge, SeverityBadge } from "./Badge";

function formatDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function FindingCard({ finding, claims }: { finding: Finding; claims: Claim[] }) {
  const [open, setOpen] = useState(false);
  const evidence = finding.claimIds
    .map((id) => claims.find((c) => c.id === id))
    .filter((c): c is Claim => Boolean(c));

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 transition hover:border-neutral-700">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <FindingTypeBadge type={finding.type} />
          <SeverityBadge severity={finding.severity} />
          <span className="text-xs text-neutral-500">{finding.topic}</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-neutral-100">{finding.headline}</p>
      <p className="mt-1 text-sm text-neutral-400">{finding.explanation}</p>

      {evidence.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setOpen((o) => !o)}
            className="text-xs font-medium text-neutral-400 underline decoration-neutral-700 underline-offset-2 hover:text-neutral-200"
          >
            {open ? "Hide receipts" : `Show receipts (${evidence.length})`}
          </button>
          {open && (
            <ol className="mt-2 space-y-2 border-l border-neutral-800 pl-3">
              {evidence.map((c) => (
                <li key={c.id} className="text-xs text-neutral-400">
                  <span className="font-medium text-neutral-300">{formatDate(c.meetingDate)}</span>{" "}
                  — {c.text}
                  <div className="mt-0.5 italic text-neutral-500">&ldquo;{c.quote}&rdquo;</div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
