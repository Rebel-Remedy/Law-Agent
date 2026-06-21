import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">
        <p className="mb-3 max-w-3xl">
          This site provides legal information and self-help education only. It is
          not a law firm and the AI assistant is not an attorney. Using this site
          does not create an attorney-client relationship. Information may be
          incomplete, outdated, or inapplicable to your jurisdiction. Verify laws,
          forms, deadlines, and procedures with official sources.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/legal/terms">Terms of Use</Link>
          <Link href="/legal/privacy">Privacy Policy</Link>
          <Link href="/legal/disclaimer">Legal Disclaimer</Link>
          <Link href="/legal/ai-disclaimer">AI Disclaimer</Link>
          <Link href="/legal/refund">Refund / Credit Policy</Link>
          <Link href="/legal/copyright">Copyright Notice</Link>
          <Link href="/contact">Contact</Link>
        </div>
        <p className="mt-4 text-xs text-slate-400">
          © {new Date().getFullYear()} Self-Help Legal AI. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
