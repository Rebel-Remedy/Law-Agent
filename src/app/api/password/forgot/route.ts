import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { createToken } from "@/lib/tokens";
import { sendEmail, resetPasswordLink } from "@/lib/email";
import { getClientIp, rateLimit } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const ip = await getClientIp();
    rateLimit(`forgot:${ip}`, 5, 60 * 60 * 1000);

    const { email } = await req.json();
    if (typeof email === "string") {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase().trim() },
      });
      if (user) {
        const token = await createToken(user.id, "PASSWORD_RESET", 60 * 60 * 1000);
        await sendEmail({
          to: user.email,
          subject: "Reset your password",
          text: `Reset your password (valid 1 hour):\n${resetPasswordLink(token)}`,
        });
      }
    }
    // Always success-shaped to prevent account enumeration.
    return ok({ ok: true });
  });
}
