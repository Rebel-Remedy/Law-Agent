import ContentPage from "@/components/ContentPage";

export default function HowItWorks() {
  return (
    <ContentPage title="How it works">
      <p>
        The assistant is designed to give genuinely useful self-help legal
        information, not shallow chatbot replies. Here is what happens when you
        ask a question:
      </p>
      <ol className="ml-5 list-decimal space-y-2">
        <li>You tell us your jurisdiction, legal topic, goal, and any deadlines.</li>
        <li>We search the owner&apos;s private, curated legal library first.</li>
        <li>
          We rank the most relevant document snippets and media transcript
          segments and label our confidence.
        </li>
        <li>
          Only if the library is insufficient — or current law, forms, fees, or
          deadlines need verification — do we check approved official sources.
        </li>
        <li>
          You get a structured answer: summary, jurisdiction check, step-by-step
          route, documents to gather, forms/agencies to check, deadline warnings,
          risks, citations, and follow-up questions.
        </li>
        <li>We deduct website credits based on the interaction type.</li>
      </ol>
      <h2>Credits, not API keys</h2>
      <p>
        You buy website credits — you never need an OpenAI account or API key. The
        backend securely pays the AI provider and meters each interaction.
      </p>
      <h2>Your privacy</h2>
      <p>
        Your conversations are confidential from other users. The protected library
        is never publicly downloadable, and media plays only through secure,
        expiring links.
      </p>
    </ContentPage>
  );
}
