import ContentPage from "@/components/ContentPage";

const faqs = [
  {
    q: "Is this legal advice?",
    a: "No. This site provides legal information and self-help education only. The AI assistant is not an attorney and no attorney-client relationship is created.",
  },
  {
    q: "Do I need an OpenAI account or API key?",
    a: "No. You buy website credits. The backend pays the AI provider for you and never exposes any API key.",
  },
  {
    q: "How are credits used?",
    a: "Different interaction types cost different amounts (for example, a basic follow-up costs 1 credit, a standard route answer costs 2, and a deep research answer costs more). We always show you the cost before a more expensive action.",
  },
  {
    q: "Do credits expire?",
    a: "Paid credit packs are typically valid for 12 months. See the Refund / Credit Policy for details.",
  },
  {
    q: "Where do answers come from?",
    a: "The assistant searches a private, curated library first and cites the sources it used. It only checks official external sources when the library is insufficient or current law must be verified.",
  },
  {
    q: "Is my information private?",
    a: "Your conversations are confidential from other users. We collect only what we need and never sell your data. See the Privacy Policy.",
  },
];

export default function FAQ() {
  return (
    <ContentPage title="Frequently asked questions">
      {faqs.map((f) => (
        <div key={f.q}>
          <h2>{f.q}</h2>
          <p>{f.a}</p>
        </div>
      ))}
    </ContentPage>
  );
}
