import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { consumeToken } from "@/lib/tokens";
import { grantFreeCreditsOnce, freeCreditsEnabled } from "@/lib/credits";
import { logSecurityEvent } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const { token } = await req.json();
    if (!token || typeof token !== "string") return fail(400, "Missing token");

    const record = await consumeToken(token, "EMAIL_VERIFY");
    if (!record) return fail(400, "Invalid or expired verification link.");

    await prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: new Date() },
    });

    let granted = false;
    if (await freeCreditsEnabled()) {
      granted = await grantFreeCreditsOnce(record.userId);
    }

    await logSecurityEvent({
      eventType: "email_verified",
      userId: record.userId,
      metadata: { freeCreditsGranted: granted },
    });

    return ok({ ok: true, freeCreditsGranted: granted });
  });
}
