import ContentPage from "@/components/ContentPage";

export default function Privacy() {
  return (
    <ContentPage title="Privacy Policy" updated="2026-06-21">
      <p>
        Legal questions are sensitive. We treat your conversations as private and
        confidential from other users, even though no attorney-client privilege is
        created.
      </p>
      <h2>Information we collect</h2>
      <ul className="space-y-2">
        <li>Account information (email, hashed password, profile preferences).</li>
        <li>Conversations, matters, and usage needed to provide the service.</li>
        <li>Payment records via our payment processor (we do not store card numbers).</li>
        <li>Security and audit logs (e.g., IP address, user agent) to protect the service.</li>
      </ul>
      <h2>How we use it</h2>
      <p>
        To operate the assistant, meter credits, provide support, ensure safety and
        security, and comply with law. Your questions are processed by our AI
        provider to generate answers.
      </p>
      <h2>What we do not do</h2>
      <ul className="space-y-2">
        <li>We do not sell your data.</li>
        <li>We do not use your legal matters for public marketing without explicit consent.</li>
      </ul>
      <h2>Retention and deletion</h2>
      <p>
        We retain conversations while your account is active. You may delete saved
        matters and may request account deletion where required by law. Some records
        (e.g., billing, security logs) may be retained as required.
      </p>
      <h2>Security</h2>
      <p>
        We encrypt data in transit, hash passwords, and limit admin access to what is
        needed for support, safety, billing, and troubleshooting.
      </p>
    </ContentPage>
  );
}
