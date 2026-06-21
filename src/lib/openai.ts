import OpenAI from "openai";
import crypto from "crypto";
import { env, features, EMBEDDING_DIM } from "./env";

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey: env.openaiApiKey });
  }
  return client;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

// Deterministic pseudo-embedding for MOCK mode so retrieval is still
// exercisable end-to-end without an API key. Hashes overlapping token windows
// into a fixed-size vector and L2-normalizes it.
export function mockEmbedding(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  for (const tok of tokens) {
    const h = crypto.createHash("md5").update(tok).digest();
    for (let i = 0; i < 8; i++) {
      const idx = h.readUInt16BE(i * 2 > h.length - 2 ? 0 : i) % EMBEDDING_DIM;
      vec[idx] += 1;
    }
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export async function createEmbedding(text: string): Promise<number[]> {
  if (!features.openaiLive) return mockEmbedding(text);
  const res = await getClient().embeddings.create({
    model: env.openaiEmbeddingModel,
    input: text.slice(0, 8000),
  });
  return res.data[0].embedding;
}

export async function createEmbeddings(texts: string[]): Promise<number[][]> {
  if (!features.openaiLive) return texts.map((t) => mockEmbedding(t));
  const res = await getClient().embeddings.create({
    model: env.openaiEmbeddingModel,
    input: texts.map((t) => t.slice(0, 8000)),
  });
  return res.data.map((d) => d.embedding);
}

export interface ChatResult {
  content: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
}

export async function chatComplete(
  messages: ChatMessage[],
  opts: { model?: string; temperature?: number } = {},
): Promise<ChatResult> {
  const model = opts.model ?? env.openaiChatModel;
  if (!features.openaiLive) {
    return mockChat(messages, model);
  }
  const res = await getClient().chat.completions.create({
    model,
    temperature: opts.temperature ?? 0.2,
    messages,
  });
  const choice = res.choices[0];
  return {
    content: choice.message.content ?? "",
    model,
    promptTokens: res.usage?.prompt_tokens ?? 0,
    completionTokens: res.usage?.completion_tokens ?? 0,
  };
}

// MOCK chat returns a structurally valid, safety-compliant answer so the full
// pipeline (citations, credit deduction, rendering) works without an API key.
function mockChat(messages: ChatMessage[], model: string): ChatResult {
  const userMsg = [...messages].reverse().find((m) => m.role === "user");
  const sourcesBlock = messages.find((m) =>
    m.content.includes("RETRIEVED LIBRARY CONTEXT"),
  );
  const hasSources = sourcesBlock
    ? !sourcesBlock.content.includes("No internal library matches")
    : false;

  const content = `**Direct summary**
This is a self-help legal information response generated in local MOCK mode (no OpenAI key configured). It demonstrates the required answer structure. Add an OPENAI_API_KEY to get real model output.

**Jurisdiction check and assumptions**
I need your jurisdiction (state/country and county/city) to be specific. I'm assuming general U.S. principles below; local rules may differ.

**What you are likely dealing with**
Based on your message — "${(userMsg?.content ?? "").slice(0, 160)}" — this appears to be a common self-help matter where understanding the process and deadlines matters most.

**Source-based explanation**
${hasSources ? "Drawing on the internal library snippets retrieved for your question (see Sources)." : "No strong internal library match was found, so this is general background only and should be verified against official sources."}

**Step-by-step route**
1. Confirm the exact rules and any notice requirements for your jurisdiction.
2. Gather and organize your documents and evidence.
3. Note every deadline and court/hearing date.
4. Prepare written communications carefully.
5. Use your local court self-help center or legal aid if available.

**Documents/evidence to gather**
Contracts, notices, correspondence, receipts, photos, and a written timeline of events.

**Forms, agencies, or courts to check**
Your local court's self-help center and your state court / statute website for current forms and filing requirements.

**Deadlines and urgency**
Legal deadlines can be strict. Verify all dates with the official court — missing one can forfeit your rights.

**Risks, exceptions, and when to seek legal help**
For urgent, high-stakes, criminal, immigration, domestic-violence, child-custody, or active court-deadline matters, consult a licensed attorney or legal aid organization promptly.

**Follow-up questions**
What is your jurisdiction, and are there any pending deadlines or court dates?

_This is legal information, not legal advice. No attorney-client relationship is created._`;

  return {
    content,
    model: `${model} (mock)`,
    promptTokens: messages.reduce((s, m) => s + Math.ceil(m.content.length / 4), 0),
    completionTokens: Math.ceil(content.length / 4),
  };
}

export async function transcribeAudio(
  filePath: string,
): Promise<{ text: string; segments: { start: number; end: number; text: string }[] }> {
  if (!features.openaiLive) {
    return {
      text: "[MOCK transcript] Transcription requires an OPENAI_API_KEY. This placeholder transcript lets ingestion and media search be exercised locally.",
      segments: [
        { start: 0, end: 15, text: "Mock transcript segment one about general legal self-help topics." },
        { start: 15, end: 30, text: "Mock transcript segment two about deadlines and official resources." },
      ],
    };
  }
  const fs = await import("fs");
  const res = await getClient().audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: env.openaiTranscribeModel,
    response_format: "verbose_json",
  });
  // verbose_json includes segments
  const anyRes = res as unknown as {
    text: string;
    segments?: { start: number; end: number; text: string }[];
  };
  return {
    text: anyRes.text,
    segments:
      anyRes.segments?.map((s) => ({ start: s.start, end: s.end, text: s.text })) ?? [],
  };
}
