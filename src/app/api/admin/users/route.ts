export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.toLowerCase().trim();
    const users = await prisma.user.findMany({
      where: q ? { email: { contains: q, mode: "insensitive" } } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { creditAccount: true, profile: true },
    });
    return ok({
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        status: u.status,
        emailVerified: !!u.emailVerified,
        balance: u.creditAccount?.currentBalance ?? 0,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
      })),
    });
  });
}
