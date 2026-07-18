"use client";

import { useState } from "react";
import { useKept } from "@/lib/store";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function AddMeetingForm() {
  const { addMeeting, loading } = useKept();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today());
  const [transcript, setTranscript] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setJustAdded(false);
    if (transcript.trim().length < 10) {
      setLocalError("Paste a real transcript or notes — at least a sentence or two.");
      return;
    }
    try {
      await addMeeting(title, date, transcript);
      setTitle("");
      setTranscript("");
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 3000);
    } catch {
      // error surfaced globally via useKept().error
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3"
    >
      <p className="text-sm font-medium text-neutral-200">Add a new meeting</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <input
          type="text"
          placeholder="Meeting title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-600 focus:outline-none"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-neutral-600 focus:outline-none"
        />
      </div>
      <textarea
        placeholder="Paste the transcript or notes for this meeting..."
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        rows={6}
        maxLength={20000}
        className="w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-600 focus:outline-none"
      />
      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-600">{transcript.length}/20,000 characters</p>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Analyzing…" : "Analyze meeting"}
        </button>
      </div>
      {localError && <p className="text-xs text-red-400">{localError}</p>}
      {justAdded && <p className="text-xs text-emerald-400">Meeting analyzed and added to the ledger.</p>}
    </form>
  );
}
