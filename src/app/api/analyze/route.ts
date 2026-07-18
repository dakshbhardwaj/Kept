import { NextRequest, NextResponse } from "next/server";
import { extractClaims, detectFindings } from "@/lib/openai";
import type { Claim, Finding, Meeting } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RequestBody {
  meeting: Meeting;
  priorClaims: Claim[];
}

function newId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { meeting, priorClaims } = body;

  if (!meeting || !meeting.transcript || meeting.transcript.trim().length < 10) {
    return NextResponse.json(
      { error: "Transcript is too short to analyze. Paste a real meeting transcript or notes." },
      { status: 400 }
    );
  }

  if (meeting.transcript.length > 20000) {
    return NextResponse.json(
      { error: "Transcript is too long (max ~20,000 characters). Trim it and try again." },
      { status: 400 }
    );
  }

  try {
    // Step 1 — extract atomic claims from just this new transcript.
    const rawClaims = await extractClaims(meeting.transcript);

    const newClaims: Claim[] = rawClaims.map((rc) => ({
      id: newId("claim"),
      meetingId: meeting.id,
      meetingDate: meeting.date,
      type: rc.type,
      text: rc.text,
      quote: rc.quote,
      topic: rc.topic,
      owner: rc.owner || undefined,
      deadline: rc.deadline || undefined,
    }));

    // Step 2 — reason over the FULL ledger (prior + new) to surface findings.
    const allClaims = [...priorClaims, ...newClaims].sort((a, b) =>
      a.meetingDate.localeCompare(b.meetingDate)
    );

    const today = new Date().toISOString().slice(0, 10);
    const rawFindings =
      allClaims.length > 0 ? await detectFindings(allClaims, today) : [];

    const findings: Finding[] = rawFindings
      .filter((f) => f.claim_indices.every((i) => i >= 0 && i < allClaims.length))
      .map((f) => ({
        id: newId("finding"),
        type: f.type,
        headline: f.headline,
        explanation: f.explanation,
        topic: f.topic,
        claimIds: f.claim_indices.map((i) => allClaims[i].id),
        severity: f.severity,
      }));

    return NextResponse.json({ newClaims, findings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error during analysis.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
