"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Me {
  email: string;
  role: string;
  balance: number;
  unmetered: boolean;
}
interface Pack {
  id: string;
  slug: string;
  name: string;
  credits: number;
  priceCents: number;
  validityDays: number;
}
interface Convo {
  id: string;
  title: string | null;
  updatedAt: string;
  matter: { id: string; title: string } | null;
  _count: { messages: number };
}
interface Matter {
  id: string;
  title: string;
  legalTopic: string | null;
  jurisdiction: string | null;
}

export default function Dashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [buying, setBuying] = useState<string | null>(null);

  async function load() {
    const [m, p, c, mt] = await Promise.all([
      fetch("/api/me").then((r) => r.json()),
      fetch("/api/packs").then((r) => r.json()),
      fetch("/api/conversations").then((r) => r.json()),
      fetch("/api/matters").then((r) => r.json()),
    ]);
    setMe(m);
    setPacks(p.packs ?? []);
    setConvos(c.conversations ?? []);
    setMatters(mt.matters ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function buy(slug: string) {
    setBuying(slug);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packSlug: slug }),
    });
    const data = await res.json();
    setBuying(null);
    if (data.url && !data.mock) {
      window.location.href = data.url;
    } else if (data.mock) {
      await load();
      alert("Mock purchase complete — credits added (Stripe not configured).");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <Link
          href="/chat"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Open assistant
        </Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Credit balance</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {me?.unmetered ? "Unlimited" : me?.balance ?? "—"}
          </p>
          {me?.unmetered && (
            <p className="mt-1 text-xs text-indigo-600">Admin — no charge</p>
          )}
        </div>
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Saved matters</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{matters.length}</p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Conversations</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{convos.length}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Buy credits</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {packs.map((p) => (
            <div key={p.id} className="rounded-xl border bg-white p-5">
              <h3 className="font-semibold">{p.name}</h3>
              <p className="mt-1 text-2xl font-bold">${(p.priceCents / 100).toFixed(2)}</p>
              <p className="text-sm text-slate-600">
                {p.credits} credits · {Math.round(p.validityDays / 30)} months
              </p>
              <button
                onClick={() => buy(p.slug)}
                disabled={buying === p.slug}
                className="mt-3 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {buying === p.slug ? "Processing…" : "Buy"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Recent conversations</h2>
          <ul className="mt-3 space-y-2">
            {convos.length === 0 && (
              <li className="text-sm text-slate-500">No conversations yet.</li>
            )}
            {convos.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/chat?c=${c.id}`}
                  className="block rounded-lg border bg-white p-3 hover:bg-slate-50"
                >
                  <p className="font-medium text-slate-800">
                    {c.title || "Untitled conversation"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {c._count.messages} messages
                    {c.matter ? ` · ${c.matter.title}` : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Saved matters</h2>
          <ul className="mt-3 space-y-2">
            {matters.length === 0 && (
              <li className="text-sm text-slate-500">No saved matters yet.</li>
            )}
            {matters.map((m) => (
              <li key={m.id} className="rounded-lg border bg-white p-3">
                <p className="font-medium text-slate-800">{m.title}</p>
                <p className="text-xs text-slate-500">
                  {[m.legalTopic, m.jurisdiction].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
