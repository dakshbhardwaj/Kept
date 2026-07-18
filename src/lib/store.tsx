"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AnalysisResult, KeptState, Meeting } from "./types";
import { EMPTY_STATE } from "./types";
import { buildSampleMeetings } from "./sampleData";

const STORAGE_KEY = "kept.state.v1";

interface KeptContextValue {
  state: KeptState;
  loading: boolean;
  error: string | null;
  addMeeting: (title: string, date: string, transcript: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  reset: () => void;
  clearError: () => void;
}

const KeptContext = createContext<KeptContextValue | null>(null);

function loadFromStorage(): KeptState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as KeptState;
    if (!parsed.meetings || !parsed.claims || !parsed.findings) return EMPTY_STATE;
    return parsed;
  } catch {
    return EMPTY_STATE;
  }
}

function saveToStorage(state: KeptState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors in the demo
  }
}

export function KeptProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<KeptState>(EMPTY_STATE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Hydrating client state from localStorage after mount is the standard
    // pattern for avoiding SSR/client hydration mismatches — this is not an
    // effect meant to synchronize with React state, so it's intentionally
    // exempt from the "no setState in effect" rule.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadFromStorage());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveToStorage(state);
  }, [state, hydrated]);

  const analyzeMeeting = useCallback(async (meeting: Meeting, priorState: KeptState) => {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meeting, priorClaims: priorState.claims }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Analysis failed.");
    }
    return data as AnalysisResult;
  }, []);

  const addMeeting = useCallback(
    async (title: string, date: string, transcript: string) => {
      setLoading(true);
      setError(null);
      try {
        const meeting: Meeting = {
          id: `meeting_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          title: title.trim() || `Meeting — ${date}`,
          date,
          transcript: transcript.trim(),
        };

        const result = await analyzeMeeting(meeting, state);

        setState((prev) => ({
          meetings: [...prev.meetings, meeting].sort((a, b) => a.date.localeCompare(b.date)),
          claims: [...prev.claims, ...result.newClaims],
          // Findings are recomputed over the WHOLE ledger each time, so replace rather than append.
          findings: result.findings,
        }));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [state, analyzeMeeting]
  );

  const loadSampleData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meetings = buildSampleMeetings();
      let claims: KeptState["claims"] = [];
      let findings: KeptState["findings"] = [];
      for (const meeting of meetings) {
        const result = await analyzeMeeting(meeting, { meetings: [], claims, findings });
        claims = [...claims, ...result.newClaims];
        findings = result.findings;
      }
      setState({ meetings, claims, findings });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sample data.");
      throw e;
    } finally {
      setLoading(false);
    }
  }, [analyzeMeeting]);

  const reset = useCallback(() => {
    setState(EMPTY_STATE);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({ state, loading, error, addMeeting, loadSampleData, reset, clearError }),
    [state, loading, error, addMeeting, loadSampleData, reset, clearError]
  );

  return <KeptContext.Provider value={value}>{children}</KeptContext.Provider>;
}

export function useKept(): KeptContextValue {
  const ctx = useContext(KeptContext);
  if (!ctx) throw new Error("useKept must be used within a KeptProvider.");
  return ctx;
}
