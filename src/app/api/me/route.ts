export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const [profile, account] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: user.id } }),
      prisma.creditAccount.findUnique({ where: { userId: user.id } }),
    ]);
    return ok({
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: !!user.emailVerified,
      profile,
      balance: account?.currentBalance ?? 0,
      unmetered: user.role === "ADMIN",
    });
  });
}
