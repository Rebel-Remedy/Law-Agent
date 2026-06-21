import Link from "next/link";

export default function Home() {
  return (
    <div>
      <section className="bg-gradient-to-b from-indigo-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <p className="mb-3 inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">
            Self-help legal information — not legal advice
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
            Understand your legal options and your next steps
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            A secure AI assistant that searches a curated legal self-help library
            first, cites its sources, and gives you a clear, step-by-step route —
            with deadline warnings and guidance on when to get professional help.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700"
            >
              Start with free credits
            </Link>
            <Link
              href="/how-it-works"
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 hover:bg-slate-50"
            >
              How it works
            </Link>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            Free starter credits after you verify your email. No subscription.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              t: "Library-first answers",
              d: "Every answer searches the owner's private, curated library before anything else and cites the exact sources used.",
            },
            {
              t: "Step-by-step routes",
              d: "Not shallow chatbot replies — structured plans with documents to gather, forms to find, and deadlines to watch.",
            },
            {
              t: "Safety built in",
              d: "Clear disclaimers, high-risk warnings, and prompts to seek a licensed attorney or legal aid when it matters.",
            },
            {
              t: "Pay with website credits",
              d: "Buy credit packs — no OpenAI account needed, no API keys exposed. We meter every interaction transparently.",
            },
            {
              t: "Private & secure",
              d: "Your conversations are confidential from other users. The protected library is never publicly downloadable.",
            },
            {
              t: "Media you can use",
              d: "When a relevant audio/video segment exists, the assistant recommends it with secure, expiring playback links.",
            },
          ].map((c) => (
            <div key={c.t} className="rounded-xl border bg-white p-6">
              <h3 className="font-semibold text-slate-900">{c.t}</h3>
              <p className="mt-2 text-sm text-slate-600">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-16">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <strong>Important:</strong> This site provides legal information and
          self-help education only. It is not a law firm, the AI assistant is not
          an attorney, and no attorney-client relationship is created. For urgent,
          complex, criminal, immigration, domestic-violence, child-custody, or
          court-deadline matters, consider contacting a licensed attorney or legal
          aid organization. Read the full{" "}
          <Link href="/legal/disclaimer" className="underline">
            legal disclaimer
          </Link>
          .
        </div>
      </section>
    </div>
  );
}
