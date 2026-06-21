"use client";

import { useState } from "react";

export default function AdminMfa() {
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    const d = await fetch("/api/admin/mfa").then((r) => r.json());
    setQr(d.qrDataUrl);
    setSecret(d.secret);
  }

  async function enable() {
    setError("");
    const res = await fetch("/api/admin/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (res.ok) {
      setEnabled(true);
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Failed to enable MFA");
    }
  }

  return (
    <div className="max-w-md rounded-xl border bg-white p-5">
      <h3 className="font-semibold text-slate-900">Admin multi-factor authentication</h3>
      <p className="mt-1 text-sm text-slate-600">
        Protect your admin account with a TOTP authenticator app. Once enabled,
        you must enter a 6-digit code at login.
      </p>
      {enabled ? (
        <p className="mt-4 rounded bg-green-50 p-3 text-sm text-green-700">
          MFA is now enabled for your account.
        </p>
      ) : (
        <>
          {!qr ? (
            <button onClick={start} className="mt-4 rounded bg-indigo-600 px-4 py-2 text-sm text-white">
              Begin MFA setup
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="MFA QR code" className="h-44 w-44" />
              <p className="text-xs text-slate-500">
                Or enter this secret manually: <code>{secret}</code>
              </p>
              <input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="6-digit code"
                className="w-full rounded border px-3 py-2 text-sm"
              />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button onClick={enable} className="rounded bg-indigo-600 px-4 py-2 text-sm text-white">
                Verify &amp; enable
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
