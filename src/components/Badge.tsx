import type { FindingType } from "@/lib/types";

const FINDING_STYLES: Record<FindingType, { label: string; classes: string; dot: string }> = {
  broken_promise: {
    label: "Broken promise",
    classes: "bg-red-500/10 text-red-300 border-red-500/30",
    dot: "bg-red-400",
  },
  contradiction: {
    label: "Contradiction",
    classes: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    dot: "bg-amber-400",
  },
  open_commitment: {
    label: "Still open",
    classes: "bg-sky-500/10 text-sky-300 border-sky-500/30",
    dot: "bg-sky-400",
  },
  kept_promise: {
    label: "Kept",
    classes: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
    dot: "bg-emerald-400",
  },
};

export function FindingTypeBadge({ type }: { type: FindingType }) {
  const s = FINDING_STYLES[type];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const SEVERITY_STYLES: Record<string, string> = {
  high: "bg-red-500/20 text-red-200",
  medium: "bg-amber-500/20 text-amber-200",
  low: "bg-neutral-500/20 text-neutral-300",
};

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.low
      }`}
    >
      {severity}
    </span>
  );
}
