"use client";

import { useEffect, useState } from "react";

interface Overview {
  users: { total: number; active: number };
  library: { documents: number; failed: number; pending: number; media: number };
  credits: { purchased: number; used: number };
  security: { highSeverityEvents: number };
}

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;

  const cards = [
    { label: "Total users", value: data.users.total },
    { label: "Active users", value: data.users.active },
    { label: "Documents", value: data.library.documents },
    { label: "Failed ingestions", value: data.library.failed },
    { label: "Pending ingestions", value: data.library.pending },
    { label: "Media assets", value: data.library.media },
    { label: "Credits purchased", value: data.credits.purchased },
    { label: "Credits used", value: data.credits.used },
    { label: "High-severity events", value: data.security.highSeverityEvents },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">{c.label}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{c.value}</p>
        </div>
      ))}
    </div>
  );
}
