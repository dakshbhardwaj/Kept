import OpenAI from "openai";
import type { Claim, ClaimType, Finding, FindingType } from "./types";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set. Add it to .env.local (see .env.example)."
      );
    }
    client = new OpenAI({ apiKey });
  }
  return client;
}

const MODEL = process.env.OPENAI_MODEL || "gpt-4o";

// ---------------------------------------------------------------------------
// Step 1: Extraction
// Reads a single meeting transcript and pulls out atomic, structured claims.
// This is intentionally narrow — it does NOT reason about history yet.
// ---------------------------------------------------------------------------

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    claims: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["commitment", "status", "decision"],
            description:
              "commitment = someone promises future work; status = a state of something right now (blocked, done, in progress); decision = a choice the group made.",
          },
          text: {
            type: "string",
            description:
              "The claim normalized to a clear third-person sentence, e.g. 'Priya will ship the billing migration by Friday.'",
          },
          quote: {
            type: "string",
            description: "The closest verbatim quote from the transcript that supports this claim.",
          },
          topic: {
            type: "string",
            description: "A short 2-5 word topic tag for grouping related claims across meetings, e.g. 'billing migration'.",
          },
          owner: {
            type: "string",
            description: "The person responsible or speaking, if identifiable. Empty string if unclear.",
          },
          deadline: {
            type: "string",
            description: "Any stated deadline, verbatim or normalized (e.g. 'Friday', 'end of sprint'). Empty string if none.",
          },
        },
        required: ["type", "text", "quote", "topic", "owner", "deadline"],
        additionalProperties: false,
      },
    },
  },
  required: ["claims"],
  additionalProperties: false,
} as const;

interface RawClaim {
  type: ClaimType;
  text: string;
  quote: string;
  topic: string;
  owner: string;
  deadline: string;
}

export async function extractClaims(transcript: string): Promise<RawClaim[]> {
  const openai = getClient();
  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "You extract atomic claims from a meeting transcript: commitments (future promises), status updates (current state of work), and decisions (choices made). " +
          "Be precise and conservative — only extract claims that are actually stated or clearly implied, never invent details. " +
          "Skip small talk, greetings, and filler. Normalize pronouns to names where the speaker is identifiable.",
      },
      {
        role: "user",
        content: `Extract all claims from this meeting transcript:\n\n${transcript}`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "claim_extraction",
        schema: EXTRACTION_SCHEMA,
        strict: true,
      },
    },
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { claims: RawClaim[] };
    return parsed.claims ?? [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Step 2: Cross-reference
// Takes the newly extracted claims plus the FULL prior claim ledger and
// reasons about relationships between them: broken promises, contradictions,
// fulfilled commitments, and things still open. This is the step that makes
// Kept an agent with memory rather than a stateless summarizer — every call
// sees the entire history, not just the newest transcript.
// ---------------------------------------------------------------------------

const FINDINGS_SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["broken_promise", "contradiction", "open_commitment", "kept_promise"],
            description:
              "broken_promise = a commitment whose deadline has clearly passed with no matching status/decision showing it was done, and it was not renewed; " +
              "contradiction = two claims (from different meetings, or a new claim vs a past one) that cannot both be true; " +
              "open_commitment = a commitment not yet due or not yet resolved either way; " +
              "kept_promise = a commitment that a later status/decision confirms was fulfilled.",
          },
          headline: {
            type: "string",
            description: "One scannable sentence summarizing the finding, written for a busy reader.",
          },
          explanation: {
            type: "string",
            description: "1-3 sentences explaining the reasoning — why these claims relate and what the discrepancy or status is.",
          },
          topic: { type: "string", description: "Short topic tag, matching the related claims' topic where possible." },
          claim_indices: {
            type: "array",
            items: { type: "integer" },
            description:
              "Indices (0-based) into the provided ALL_CLAIMS list identifying which claims this finding is about, in chronological order.",
          },
          severity: {
            type: "string",
            enum: ["low", "medium", "high"],
            description: "How significant this is: high = broken promise or direct contradiction on an important topic; medium = open item aging; low = minor or informational.",
          },
        },
        required: ["type", "headline", "explanation", "topic", "claim_indices", "severity"],
        additionalProperties: false,
      },
    },
  },
  required: ["findings"],
  additionalProperties: false,
} as const;

interface RawFinding {
  type: FindingType;
  headline: string;
  explanation: string;
  topic: string;
  claim_indices: number[];
  severity: "low" | "medium" | "high";
}

/**
 * allClaims must be the full ledger (past + newly extracted from this meeting),
 * each already carrying its real id/meetingDate so we can map indices back.
 * newClaimIds tells the model (via prompt) which ones are new this round, but
 * it is asked to re-evaluate the WHOLE history — a claim from meeting 1 can
 * only be confirmed "kept" once meeting 4 shows it done, for example.
 */
export async function detectFindings(
  allClaims: Claim[],
  today: string
): Promise<RawFinding[]> {
  if (allClaims.length === 0) return [];
  const openai = getClient();

  const claimList = allClaims
    .map(
      (c, i) =>
        `[${i}] (${c.meetingDate}, ${c.type}${c.owner ? ", owner: " + c.owner : ""}${
          c.deadline ? ", deadline: " + c.deadline : ""
        }, topic: ${c.topic}) ${c.text}`
    )
    .join("\n");

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are Kept, an agent that holds a team's full meeting history in memory and catches what humans forget: broken promises, contradictions between what was said at different times, commitments still open, and commitments that were actually kept. " +
          `Today's date is ${today}. ` +
          "Reason across the ENTIRE claim list, not just the newest entries — a contradiction can involve a claim from weeks ago. " +
          "Only report a broken_promise when a deadline has clearly passed and nothing later shows it was resolved or explicitly renewed/rescheduled. " +
          "Only report a contradiction when two claims genuinely cannot both be true (not just a topic being revisited normally). " +
          "Do not repeat the same underlying issue as multiple findings. Be precise, not alarmist — under-claim rather than invent a discrepancy that isn't really there.",
      },
      {
        role: "user",
        content: `ALL_CLAIMS (chronological, indexed):\n${claimList}\n\nAnalyze this full history and report findings.`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "findings_detection",
        schema: FINDINGS_SCHEMA,
        strict: true,
      },
    },
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { findings: RawFinding[] };
    return parsed.findings ?? [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Ask Kept: grounded Q&A over the claim ledger + findings.
// Answers are required to cite which claims/meetings they're drawing from,
// and the model is instructed to say so plainly when the ledger has no answer.
// ---------------------------------------------------------------------------

export async function askKept(
  question: string,
  allClaims: Claim[],
  findings: Finding[]
): Promise<string> {
  const openai = getClient();

  const claimList = allClaims
    .map((c, i) => `[${i}] (${c.meetingDate}) ${c.text} — "${c.quote}"`)
    .join("\n");
  const findingList = findings
    .map((f) => `- (${f.type}, ${f.severity}) ${f.headline}: ${f.explanation}`)
    .join("\n");

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are Kept's Q&A assistant. Answer ONLY using the claim ledger and findings provided below — never invent facts. " +
          "When you answer, mention the meeting date(s) your answer is based on. " +
          "If the ledger genuinely has no relevant information, say so plainly instead of guessing. Keep answers tight — 2-5 sentences.",
      },
      {
        role: "user",
        content: `CLAIM LEDGER:\n${claimList}\n\nFINDINGS:\n${findingList}\n\nQUESTION: ${question}`,
      },
    ],
  });

  return completion.choices[0]?.message?.content ?? "I couldn't generate an answer.";
}
