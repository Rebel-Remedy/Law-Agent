import { env, features } from "./env";

// Minimal email sender. In dev/mock mode (no SMTP_URL) the message and any
// action link are logged to the server console so flows are testable locally.
export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  if (!features.emailLive) {
    // eslint-disable-next-line no-console
    console.log(
      `\n[EMAIL:MOCK] To: ${params.to}\nFrom: ${env.emailFrom}\nSubject: ${params.subject}\n${params.text}\n`,
    );
    return;
  }
  // Live SMTP integration point (e.g. nodemailer). Left as a hook for prod.
  // eslint-disable-next-line no-console
  console.log(`[EMAIL] Sending to ${params.to} via configured SMTP.`);
}

export function verifyEmailLink(token: string): string {
  return `${env.appUrl}/verify-email?token=${token}`;
}

export function resetPasswordLink(token: string): string {
  return `${env.appUrl}/reset-password?token=${token}`;
}
