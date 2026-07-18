import { NextRequest, NextResponse } from "next/server";
import { askKept } from "@/lib/openai";
import type { Claim, Finding } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

interface RequestBody {
  question: string;
  claims: Claim[];
  findings: Finding[];
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { question, claims, findings } = body;

  if (!question || question.trim().length < 3) {
    return NextResponse.json({ error: "Ask a real question." }, { status: 400 });
  }

  if (!claims || claims.length === 0) {
    return NextResponse.json({
      answer: "There's no meeting history yet — add at least one transcript first.",
    });
  }

  try {
    const answer = await askKept(question, claims, findings ?? []);
    return NextResponse.json({ answer });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
