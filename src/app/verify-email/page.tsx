"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function Verify() {
  const params = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    if (!token) {
      setState("error");
      return;
    }
    fetch("/api/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setGranted(!!d.freeCreditsGranted);
          setState("ok");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {state === "loading" && <p>Verifying…</p>}
      {state === "ok" && (
        <>
          <h1 className="text-2xl font-bold text-slate-900">Email verified</h1>
          <p className="mt-3 text-slate-600">
            {granted
              ? "Your free starter credits have been added."
              : "Your email is verified."}
          </p>
          <Link href="/login" className="mt-6 inline-block text-indigo-600 underline">
            Log in
          </Link>
        </>
      )}
      {state === "error" && (
        <>
          <h1 className="text-2xl font-bold text-slate-900">Verification failed</h1>
          <p className="mt-3 text-slate-600">
            This link is invalid or expired. Try registering again or request a new
            link.
          </p>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}
