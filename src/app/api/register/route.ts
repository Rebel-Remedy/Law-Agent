import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { ok, fail, handle } from "@/lib/api";
import { createToken } from "@/lib/tokens";
import { sendEmail, verifyEmailLink } from "@/lib/email";
import { ensureCreditAccount } from "@/lib/credits";
import { getClientIp, logSecurityEvent, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const ip = await getClientIp();
    const rl = rateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) return fail(429, "Too many registration attempts. Try later.");

    const body = await req.json();
    const parsed = registerSchema.parse(body);
    const email = parsed.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Avoid account enumeration: respond success-shaped.
      return ok({ ok: true });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        signupIp: ip,
        termsAcceptedAt: new Date(),
        privacyAcceptedAt: new Date(),
        profile: { create: { displayName: parsed.displayName } },
      },
    });
    await ensureCreditAccount(user.id);

    const token = await createToken(user.id, "EMAIL_VERIFY");
    await sendEmail({
      to: email,
      subject: "Verify your email",
      text: `Welcome! Verify your email to activate your account and receive free starter credits:\n${verifyEmailLink(token)}`,
    });

    await logSecurityEvent({
      eventType: "user_registered",
      userId: user.id,
      metadata: { email },
    });

    return ok({ ok: true });
  });
}
