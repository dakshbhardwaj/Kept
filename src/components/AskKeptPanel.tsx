"use client";

import { useState } from "react";
import { useKept } from "@/lib/store";

interface Exchange {
  question: string;
  answer: string;
}

const SUGGESTIONS = [
  "What's still open right now?",
  "Has anything been contradicted?",
  "What did we decide about billing?",
];

export function AskKeptPanel() {
  const { state } = useKept();
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<Exchange[]>([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string) {
    if (!q.trim()) return;
    setAsking(true);
    setError(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, claims: state.claims, findings: state.findings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to answer.");
      setHistory((h) => [...h, { question: q, answer: data.answer }]);
      setQuestion("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
      <p className="text-sm font-medium text-neutral-200">Ask Kept</p>
      <p className="text-xs text-neutral-500">
        Questions are answered strictly from the claim ledger above — never invented.
      </p>

      {history.length > 0 && (
        <div className="max-h-64 space-y-3 overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-950 p-3">
          {history.map((ex, i) => (
            <div key={i} className="text-sm">
              <p className="font-medium text-neutral-300">You: {ex.question}</p>
              <p className="mt-1 text-neutral-400">{ex.answer}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            disabled={asking || state.claims.length === 0}
            className="rounded-full border border-neutral-800 px-3 py-1 text-xs text-neutral-400 transition hover:border-neutral-600 hover:text-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={state.claims.length === 0 ? "Add a meeting first…" : "Ask about the history…"}
          disabled={state.claims.length === 0}
          className="flex-1 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-600 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={asking || state.claims.length === 0}
          className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {asking ? "…" : "Ask"}
        </button>
      </form>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
