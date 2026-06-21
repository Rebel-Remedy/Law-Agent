"use client";

import { useEffect, useState } from "react";

interface Me {
  email: string;
  role: string;
  emailVerified: boolean;
  balance: number;
  profile: { displayName?: string; state?: string; country?: string } | null;
}

export default function Account() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then(setMe);
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Account settings</h1>
      {me && (
        <div className="mt-6 space-y-3 rounded-xl border bg-white p-5 text-sm">
          <Row label="Email" value={me.email} />
          <Row label="Role" value={me.role} />
          <Row label="Email verified" value={me.emailVerified ? "Yes" : "No"} />
          <Row label="Display name" value={me.profile?.displayName || "—"} />
          <Row label="Credit balance" value={me.role === "ADMIN" ? "Unlimited (admin)" : String(me.balance)} />
        </div>
      )}
      <p className="mt-6 text-sm text-slate-500">
        To change your password, use the &ldquo;Forgot password?&rdquo; link on the
        login page. To delete your account or request data deletion, contact
        support.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b py-2 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}
