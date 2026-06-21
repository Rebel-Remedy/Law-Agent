"use client";

import { useEffect, useState } from "react";

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});

  async function load() {
    const d = await fetch("/api/admin/settings").then((r) => r.json());
    setSettings(d.settings ?? {});
  }
  useEffect(() => {
    load();
  }, []);

  async function update(key: string, value: string | number | boolean) {
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    load();
  }

  const freeAmount = Number(settings["free_credit_amount"] ?? 5);
  const freeEnabled = settings["free_credits_enabled"] !== false;
  const externalDisabled = settings["external_search_disabled"] === true;
  const promptNote = String(settings["global_prompt_note"] ?? "");

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold text-slate-900">Free credits</h3>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={freeEnabled}
            onChange={(e) => update("free_credits_enabled", e.target.checked)}
          />
          Free credits enabled
        </label>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <span>Free credit amount</span>
          <input
            type="number"
            defaultValue={freeAmount}
            onBlur={(e) => update("free_credit_amount", parseInt(e.target.value, 10))}
            className="w-20 rounded border px-2 py-1"
          />
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold text-slate-900">External search</h3>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={externalDisabled}
            onChange={(e) => update("external_search_disabled", e.target.checked)}
          />
          Disable external search fallback (library only)
        </label>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold text-slate-900">Global prompt note</h3>
        <p className="mt-1 text-xs text-slate-500">
          Optional note appended to admin guidance (e.g. seasonal disclaimers).
        </p>
        <textarea
          defaultValue={promptNote}
          onBlur={(e) => update("global_prompt_note", e.target.value)}
          rows={3}
          className="mt-2 w-full rounded border px-2 py-1.5 text-sm"
        />
      </div>
    </div>
  );
}
