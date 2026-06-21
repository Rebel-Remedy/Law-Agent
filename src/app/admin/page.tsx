"use client";

import { useEffect, useState } from "react";
import AdminOverview from "@/components/admin/AdminOverview";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminLibrary from "@/components/admin/AdminLibrary";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminSecurity from "@/components/admin/AdminSecurity";
import AdminMfa from "@/components/admin/AdminMfa";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users & credits" },
  { id: "library", label: "Library & ingestion" },
  { id: "settings", label: "AI & site settings" },
  { id: "security", label: "Security & logs" },
  { id: "mfa", label: "My MFA" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AdminPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((m) => setAuthorized(m.role === "ADMIN"));
  }, []);

  if (authorized === false) {
    return <div className="mx-auto max-w-5xl px-4 py-10">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Admin</h1>
      <div className="mt-4 flex flex-wrap gap-2 border-b">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm font-medium ${
              tab === t.id
                ? "border-b-2 border-indigo-600 text-indigo-700"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "overview" && <AdminOverview />}
        {tab === "users" && <AdminUsers />}
        {tab === "library" && <AdminLibrary />}
        {tab === "settings" && <AdminSettings />}
        {tab === "security" && <AdminSecurity />}
        {tab === "mfa" && <AdminMfa />}
      </div>
    </div>
  );
}
