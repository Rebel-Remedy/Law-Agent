import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { consumeToken } from "@/lib/tokens";
import { strongPassword } from "@/lib/validation";
import { logSecurityEvent } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const { token, password } = await req.json();
    if (!token || typeof token !== "string") return fail(400, "Missing token");
    const parsed = strongPassword.safeParse(password);
    if (!parsed.success) return fail(400, parsed.error.issues[0].message);

    const record = await consumeToken(token, "PASSWORD_RESET");
    if (!record) return fail(400, "Invalid or expired reset link.");

    const passwordHash = await bcrypt.hash(parsed.data, 12);
    await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });

    await logSecurityEvent({
      eventType: "password_reset",
      userId: record.userId,
    });

    return ok({ ok: true });
  });
}
