import ContentPage from "@/components/ContentPage";

export default function Disclaimer() {
  return (
    <ContentPage title="Legal Disclaimer" updated="2026-06-21">
      <ul className="space-y-2">
        <li>This site provides legal information and self-help education only.</li>
        <li>This site is not a law firm.</li>
        <li>The AI assistant is not an attorney.</li>
        <li>No attorney-client relationship is created by using this site.</li>
        <li>
          Information may be incomplete, outdated, or not applicable to your
          jurisdiction or specific facts.
        </li>
        <li>
          You are responsible for verifying laws, forms, deadlines, and procedures
          with the proper court or official source.
        </li>
        <li>
          For urgent, complex, criminal, immigration, domestic-violence,
          child-custody, or court-deadline matters, consider contacting a licensed
          attorney or legal aid organization.
        </li>
      </ul>
      <p>
        The assistant may explain procedures, summarize public resources, identify
        possible forms, help you prepare questions, and suggest next steps. It does
        not represent you, does not guarantee any outcome, and cannot replace advice
        from a licensed attorney about your specific situation.
      </p>
    </ContentPage>
  );
}
