import ContentPage from "@/components/ContentPage";

export default function Copyright() {
  return (
    <ContentPage title="Copyright & Library Protection Notice" updated="2026-06-21">
      <p>
        The legal self-help library available through this service is the protected
        intellectual property of the site owner and/or its licensors. It is provided
        to power the assistant&apos;s answers — not for download or redistribution.
      </p>
      <ul className="space-y-2">
        <li>You receive only limited, relevant snippets and citations needed to answer your question.</li>
        <li>Media plays only through secure, time-limited links; permanent raw file URLs are not provided.</li>
        <li>You may not scrape, bulk-extract, copy, or redistribute the library or large portions of any work.</li>
        <li>We log and monitor suspicious retrieval patterns and may suspend accounts that attempt extraction.</li>
      </ul>
      <p>
        To request permission for any use beyond personal self-help reference,
        contact the site owner.
      </p>
    </ContentPage>
  );
}
