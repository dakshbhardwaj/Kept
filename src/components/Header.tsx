"use client";

import { useKept } from "@/lib/store";

export function Header() {
  const { state, loading, loadSampleData, reset } = useKept();

  return (
    <header className="border-b border-neutral-800">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-100 text-sm font-bold text-neutral-900">
              K
            </span>
            <h1 className="text-lg font-semibold tracking-tight text-neutral-100">Kept</h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500">
            The AI that remembers what your team actually said — across every meeting, not just the last one.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={() => loadSampleData()}
            disabled={loading}
            className="rounded-lg border border-neutral-700 px-3 py-2 text-sm font-medium text-neutral-200 transition hover:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Working…" : "Load sample timeline"}
          </button>
          {state.meetings.length > 0 && (
            <button
              onClick={() => {
                if (confirm("Clear all meetings and findings? This can't be undone.")) reset();
              }}
              className="rounded-lg border border-neutral-800 px-3 py-2 text-sm text-neutral-500 transition hover:border-neutral-600 hover:text-neutral-300"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
