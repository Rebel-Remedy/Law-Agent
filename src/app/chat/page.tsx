"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { INTERACTION_OPTIONS, LEGAL_TOPICS } from "@/lib/client";

interface Citation {
  sourceType: string;
  title: string;
  pageNumber?: number | null;
  excerpt?: string;
  confidence?: number;
}
interface MediaRec {
  mediaId: string;
  title: string;
  startTime: number;
  endTime: number;
  playbackEnabled: boolean;
}
interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  matchLabel?: string;
  creditsCharged?: number;
  citations?: Citation[];
  media?: MediaRec[];
  flagged?: boolean;
  messageId?: string;
}

function renderMarkdownish(text: string) {
  // Minimal, safe markdown rendering: bold + line breaks. We escape HTML first.
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const bold = escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return bold.replace(/\n/g, "<br/>");
}

function ChatInner() {
  const params = useSearchParams();
  const [conversationId, setConversationId] = useState<string | null>(params.get("c"));
  const [balance, setBalance] = useState<number | null>(null);
  const [unmetered, setUnmetered] = useState(false);

  const [matterTitle, setMatterTitle] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [legalTopic, setLegalTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [interactionType, setInteractionType] = useState<typeof INTERACTION_OPTIONS[number]["value"]>("standard");
  const [message, setMessage] = useState("");

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeCitations, setActiveCitations] = useState<Citation[]>([]);
  const [activeMedia, setActiveMedia] = useState<MediaRec[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const cost = INTERACTION_OPTIONS.find((o) => o.value === interactionType)?.cost ?? 2;

  async function loadMe() {
    const m = await fetch("/api/me").then((r) => r.json());
    setBalance(m.balance);
    setUnmetered(m.unmetered);
  }

  async function loadConversation(id: string) {
    const res = await fetch(`/api/conversations/${id}`);
    if (!res.ok) return;
    const { conversation } = await res.json();
    setTurns(
      conversation.messages
        .filter((m: { role: string }) => m.role !== "SYSTEM")
        .map((m: { role: string; content: string; matchLabel?: string; creditsCharged?: number; citations?: Citation[] }) => ({
          role: m.role === "USER" ? "user" : "assistant",
          content: m.content,
          matchLabel: m.matchLabel,
          creditsCharged: m.creditsCharged,
          citations: m.citations,
        })),
    );
  }

  useEffect(() => {
    loadMe();
    if (conversationId) loadConversation(conversationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, loading]);

  async function send() {
    if (!message.trim() || loading) return;
    setError("");
    const userTurn: ChatTurn = { role: "user", content: message };
    setTurns((t) => [...t, userTurn]);
    const sent = message;
    setMessage("");
    setLoading(true);

    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: conversationId || undefined,
        message: sent,
        jurisdiction: jurisdiction || undefined,
        legalTopic: legalTopic || undefined,
        goal: goal || undefined,
        deadline: deadline || undefined,
        interactionType,
      }),
    });
    setLoading(false);

    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Something went wrong.");
      return;
    }
    const data = await res.json();
    setConversationId(data.conversationId);
    setBalance(data.balanceAfter);
    setActiveCitations(data.citations ?? []);
    setActiveMedia(data.mediaRecommendations ?? []);
    setTurns((t) => [
      ...t,
      {
        role: "assistant",
        content: data.content,
        matchLabel: data.matchLabel,
        creditsCharged: data.creditsCharged,
        citations: data.citations,
        media: data.mediaRecommendations,
        flagged: data.flaggedForReview,
        messageId: data.messageId,
      },
    ]);
  }

  async function saveMatter() {
    const title = matterTitle || turns.find((t) => t.role === "user")?.content?.slice(0, 60) || "Untitled matter";
    await fetch("/api/matters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        legalTopic: legalTopic || undefined,
        jurisdiction: jurisdiction || undefined,
        conversationId: conversationId || undefined,
      }),
    });
    alert("Saved to matters.");
  }

  async function playMedia(m: MediaRec) {
    const res = await fetch("/api/media/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaId: m.mediaId, start: m.startTime, end: m.endTime }),
    });
    if (!res.ok) {
      alert("Playback unavailable.");
      return;
    }
    const { url } = await res.json();
    window.open(url, "_blank");
  }

  async function report(messageId?: string) {
    if (!messageId) return;
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, type: "report" }),
    }).catch(() => {});
    alert("Thank you — this answer was reported for review.");
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[260px_1fr_300px]">
      {/* Left: intake */}
      <aside className="space-y-3 rounded-xl border bg-white p-4 text-sm">
        <h2 className="font-semibold text-slate-900">Your matter</h2>
        <div>
          <label className="block text-xs font-medium text-slate-600">Matter title</label>
          <input value={matterTitle} onChange={(e) => setMatterTitle(e.target.value)} className="mt-1 w-full rounded border px-2 py-1.5" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Jurisdiction</label>
          <input value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)} placeholder="e.g. Kansas, Johnson County" className="mt-1 w-full rounded border px-2 py-1.5" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Legal topic</label>
          <select value={legalTopic} onChange={(e) => setLegalTopic(e.target.value)} className="mt-1 w-full rounded border px-2 py-1.5">
            <option value="">Select…</option>
            {LEGAL_TOPICS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Your goal</label>
          <input value={goal} onChange={(e) => setGoal(e.target.value)} className="mt-1 w-full rounded border px-2 py-1.5" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Deadline / court date</label>
          <input value={deadline} onChange={(e) => setDeadline(e.target.value)} placeholder="e.g. 2026-07-01" className="mt-1 w-full rounded border px-2 py-1.5" />
        </div>
        <button onClick={saveMatter} className="mt-2 w-full rounded bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200">
          Save to matter
        </button>
      </aside>

      {/* Center: chat */}
      <section className="flex min-h-[70vh] flex-col rounded-xl border bg-white">
        <div className="flex items-center justify-between border-b px-4 py-2 text-sm">
          <span className="font-medium text-slate-700">Legal self-help assistant</span>
          <span className="text-slate-500">
            {unmetered ? "Admin — unmetered" : `Balance: ${balance ?? "…"} credits`}
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {turns.length === 0 && (
            <p className="text-sm text-slate-500">
              Describe your situation. Add your jurisdiction and any deadlines on the
              left so the assistant can be specific. This is legal information, not
              legal advice.
            </p>
          )}
          {turns.map((t, i) => (
            <div key={i} className={t.role === "user" ? "text-right" : ""}>
              <div
                className={
                  t.role === "user"
                    ? "inline-block max-w-[85%] rounded-2xl bg-indigo-600 px-4 py-2 text-left text-white"
                    : "inline-block max-w-[95%] rounded-2xl bg-slate-100 px-4 py-3 text-slate-800"
                }
              >
                {t.role === "assistant" ? (
                  <div className="prose-answer text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdownish(t.content) }} />
                ) : (
                  <span className="text-sm">{t.content}</span>
                )}
              </div>
              {t.role === "assistant" && (
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                  {t.matchLabel && <span className="rounded bg-slate-200 px-2 py-0.5">{t.matchLabel}</span>}
                  {typeof t.creditsCharged === "number" && <span>{t.creditsCharged} credits</span>}
                  <button onClick={() => report(t.messageId)} className="underline">Report answer</button>
                </div>
              )}
            </div>
          ))}
          {loading && <p className="text-sm text-slate-500">Searching the library and preparing your route…</p>}
          <div ref={bottomRef} />
        </div>

        <div className="border-t p-3">
          <div className="mb-2 flex items-center gap-2 text-xs">
            <select
              value={interactionType}
              onChange={(e) => setInteractionType(e.target.value as typeof interactionType)}
              className="rounded border px-2 py-1"
            >
              {INTERACTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label} ({o.cost} cr)</option>
              ))}
            </select>
            {!unmetered && cost > 2 && (
              <span className="text-amber-700">This action costs {cost} credits.</span>
            )}
          </div>
          {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              placeholder="Describe your legal question…"
              className="flex-1 resize-none rounded-lg border px-3 py-2 text-sm"
            />
            <button
              onClick={send}
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      </section>

      {/* Right: sources + media */}
      <aside className="space-y-4 rounded-xl border bg-white p-4 text-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Sources</h2>
          {activeCitations.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Citations from the latest answer appear here.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {activeCitations.map((c, i) => (
                <li key={i} className="rounded border p-2">
                  <p className="font-medium text-slate-700">
                    {c.sourceType === "external" ? "External" : "Library"}: {c.title}
                    {c.pageNumber ? ` (p.${c.pageNumber})` : ""}
                  </p>
                  {c.excerpt && <p className="mt-1 text-xs text-slate-500">{c.excerpt}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="font-semibold text-slate-900">Recommended media</h2>
          {activeMedia.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Relevant audio/video appears here.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {activeMedia.map((m) => (
                <li key={m.mediaId} className="rounded border p-2">
                  <p className="font-medium text-slate-700">{m.title}</p>
                  <p className="text-xs text-slate-500">
                    {Math.round(m.startTime)}s–{Math.round(m.endTime)}s
                  </p>
                  {m.playbackEnabled && (
                    <button onClick={() => playMedia(m)} className="mt-1 text-xs text-indigo-600 underline">
                      Play secure clip
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense>
      <ChatInner />
    </Suspense>
  );
}
