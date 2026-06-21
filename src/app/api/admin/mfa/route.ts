import { authenticator } from "otplib";
import qrcode from "qrcode";
import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { logAdminAction } from "@/lib/security";
import { z } from "zod";

// Step 1: generate a secret + provisioning QR (not yet enabled).
export async function GET() {
  return handle(async () => {
    const admin = await requireAdmin();
    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(admin.email, "Legal AI Agent", secret);
    const qrDataUrl = await qrcode.toDataURL(otpauth);
    // Store provisional secret; only marked enabled after verification.
    await prisma.user.update({
      where: { id: admin.id },
      data: { mfaSecret: secret, mfaEnabled: false },
    });
    return ok({ secret, otpauth, qrDataUrl, enabled: false });
  });
}

const enableSchema = z.object({ token: z.string().min(6) });

// Step 2: verify a code and enable MFA.
export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { token } = enableSchema.parse(await req.json());
    if (!admin.mfaSecret) return fail(400, "Start MFA setup first");
    const valid = authenticator.verify({
      token: token.replace(/\s/g, ""),
      secret: admin.mfaSecret,
    });
    if (!valid) return fail(400, "Invalid authenticator code");
    await prisma.user.update({
      where: { id: admin.id },
      data: { mfaEnabled: true },
    });
    await logAdminAction({
      adminUserId: admin.id,
      action: "mfa_enabled",
      targetType: "user",
      targetId: admin.id,
    });
    return ok({ enabled: true });
  });
}
