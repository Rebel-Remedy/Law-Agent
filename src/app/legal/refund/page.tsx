import ContentPage from "@/components/ContentPage";

export default function Refund() {
  return (
    <ContentPage title="Refund / Credit Policy" updated="2026-06-21">
      <h2>Website credits</h2>
      <p>
        Credits are for website usage and are <strong>not</strong> OpenAI account
        credits. They let you use the AI assistant on this site.
      </p>
      <h2>Expiration</h2>
      <p>
        Paid credit packs are valid for 12 months from purchase unless stated
        otherwise. Promotional credits may expire sooner. Free starter credits are
        granted once per eligible account.
      </p>
      <h2>Refunds</h2>
      <ul className="space-y-2">
        <li>Unused credits may be refundable at our discretion within a reasonable period after purchase.</li>
        <li>Partially used packs are generally non-refundable for the used portion.</li>
        <li>Refund requests should be sent to support with your account email and purchase details.</li>
      </ul>
      <h2>Disputes and chargebacks</h2>
      <p>
        Filing a chargeback may result in suspension of access pending review. Abuse
        or policy violations may result in account suspension and forfeiture of
        credits.
      </p>
    </ContentPage>
  );
}
