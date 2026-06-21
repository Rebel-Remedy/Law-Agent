export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const [events, externalLogs, flaggedMessages] = await Promise.all([
      prisma.securityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.externalSearchLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.message.findMany({
        where: { flaggedForReview: true },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, conversationId: true, content: true, createdAt: true },
      }),
    ]);
    return ok({ events, externalLogs, flaggedMessages });
  });
}
