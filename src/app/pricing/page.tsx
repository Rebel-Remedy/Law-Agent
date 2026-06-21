import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getFreeCreditAmount } from "@/lib/credits";

export const dynamic = "force-dynamic";

export default async function Pricing() {
  const [packs, freeAmount] = await Promise.all([
    prisma.creditPack.findMany({ where: { active: true }, orderBy: { priceCents: "asc" } }),
    getFreeCreditAmount(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Pricing &amp; credits</h1>
      <p className="mt-2 text-slate-600">
        Buy website credits — no subscription, no OpenAI account needed.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-4">
        <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50 p-6">
          <h3 className="font-semibold text-indigo-900">Free starter</h3>
          <p className="mt-2 text-3xl font-bold text-indigo-900">
            {freeAmount}
            <span className="text-base font-normal"> credits</span>
          </p>
          <p className="mt-2 text-sm text-indigo-800">
            Granted once after you verify your email.
          </p>
          <Link
            href="/register"
            className="mt-4 block rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-indigo-700"
          >
            Start free
          </Link>
        </div>

        {packs.map((p) => (
          <div key={p.id} className="rounded-xl border bg-white p-6">
            <h3 className="font-semibold text-slate-900">{p.name}</h3>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              ${(p.priceCents / 100).toFixed(2)}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {p.credits} credits · valid {Math.round(p.validityDays / 30)} months
            </p>
            <Link
              href="/dashboard?buy=1"
              className="mt-4 block rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Buy (sign in)
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
        <p className="font-medium text-slate-800">What credits are used for</p>
        <p className="mt-1">
          Basic follow-up: 1 credit · Standard route answer: 2 credits · Deep
          research (external verification): 4 credits · Drafting help: 4 credits ·
          Media transcript search: 1 credit. We show the cost before any
          higher-cost action.
        </p>
        <p className="mt-3 text-xs text-slate-500">
          Credits are for website usage, not actual OpenAI account credits. Paid
          packs are valid for 12 months. See the{" "}
          <Link href="/legal/refund" className="underline">
            Refund / Credit Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
