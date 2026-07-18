// Core domain types for Kept.
//
// Kept ingests meeting transcripts one at a time and maintains a persistent
// "claim ledger" across all of them. Every new transcript is reasoned about
// in the context of everything said before it — that cross-session memory
// is what makes this an agent rather than a single prompt/response wrapper.

export type ClaimType = "commitment" | "status" | "decision";

export interface Claim {
  id: string;
  meetingId: string;
  meetingDate: string; // ISO date
  type: ClaimType;
  text: string; // the atomic claim, normalized to third person, e.g. "Priya will ship the billing migration"
  quote: string; // the verbatim quote it was extracted from
  topic: string; // short topic tag for grouping, e.g. "billing migration"
  owner?: string; // person responsible, if identifiable
  deadline?: string; // ISO date or human phrase like "end of week", if stated
}

export interface Meeting {
  id: string;
  date: string; // ISO date
  title: string;
  transcript: string;
}

export type FindingType = "broken_promise" | "contradiction" | "open_commitment" | "kept_promise";

export interface Finding {
  id: string;
  type: FindingType;
  headline: string; // one-line summary judges can scan
  explanation: string; // why the model flagged this
  topic: string;
  claimIds: string[]; // the claims involved, in chronological order
  severity: "low" | "medium" | "high";
}

export interface AnalysisResult {
  newClaims: Claim[];
  findings: Finding[];
}

export interface KeptState {
  meetings: Meeting[];
  claims: Claim[];
  findings: Finding[];
}

export const EMPTY_STATE: KeptState = {
  meetings: [],
  claims: [],
  findings: [],
};
