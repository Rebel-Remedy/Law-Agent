"use client";

import { useEffect, useState } from "react";

interface Event {
  id: string;
  eventType: string;
  severity: string;
  ipAddress: string | null;
  createdAt: string;
}
interface ExternalLog {
  id: string;
  query: string;
  reason: string | null;
  createdAt: string;
}
interface Flagged {
  id: string;
  content: string;
  createdAt: string;
}

export default function AdminSecurity() {
  const [events, setEvents] = useState<Event[]>([]);
  const [logs, setLogs] = useState<ExternalLog[]>([]);
  const [flagged, setFlagged] = useState<Flagged[]>([]);

  useEffect(() => {
    fetch("/api/admin/security-events")
      .then((r) => r.json())
      .then((d) => {
        setEvents(d.events ?? []);
        setLogs(d.externalLogs ?? []);
        setFlagged(d.flaggedMessages ?? []);
      });
  }, []);

  return (
    <div className="space-y-8 text-sm">
      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Security events</h3>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Severity</th><th className="px-3 py-2">IP</th><th className="px-3 py-2">When</th></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="px-3 py-2">{e.eventType}</td>
                  <td className="px-3 py-2">{e.severity}</td>
                  <td className="px-3 py-2">{e.ipAddress}</td>
                  <td className="px-3 py-2">{new Date(e.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {events.length === 0 && <tr><td className="px-3 py-3 text-slate-500" colSpan={4}>No events.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-slate-900">External search log</h3>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr><th className="px-3 py-2">Query</th><th className="px-3 py-2">Reason</th><th className="px-3 py-2">When</th></tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-t">
                  <td className="px-3 py-2">{l.query.slice(0, 80)}</td>
                  <td className="px-3 py-2">{l.reason}</td>
                  <td className="px-3 py-2">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td className="px-3 py-3 text-slate-500" colSpan={3}>No external searches.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Flagged conversations</h3>
        <ul className="space-y-2">
          {flagged.map((f) => (
            <li key={f.id} className="rounded border bg-white p-3 text-xs text-slate-600">
              {f.content.slice(0, 200)}…
            </li>
          ))}
          {flagged.length === 0 && <li className="text-slate-500">No flagged messages.</li>}
        </ul>
      </div>
    </div>
  );
}
