"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function SiteHeader() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-slate-900">
          Self-Help Legal AI
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-slate-600 md:flex">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/legal/disclaimer">Disclaimer</Link>
        </nav>
        <div className="flex items-center gap-3 text-sm">
          {session ? (
            <>
              <Link href="/chat" className="text-slate-700">Chat</Link>
              <Link href="/dashboard" className="text-slate-700">Dashboard</Link>
              {isAdmin && (
                <Link href="/admin" className="font-medium text-indigo-700">Admin</Link>
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-slate-700">Log in</Link>
              <Link
                href="/register"
                className="rounded bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
              >
                Start free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
