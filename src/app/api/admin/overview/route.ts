export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const [
      userCount,
      activeUsers,
      docCount,
      failedDocs,
      mediaCount,
      revenueAgg,
      usageAgg,
      pendingDocs,
      securityHigh,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.document.count(),
      prisma.document.count({ where: { ingestionStatus: "FAILED" } }),
      prisma.mediaAsset.count(),
      prisma.creditTransaction.aggregate({
        where: { type: "PURCHASE" },
        _sum: { amount: true },
      }),
      prisma.creditTransaction.aggregate({
        where: { type: "USAGE" },
        _sum: { amount: true },
      }),
      prisma.document.count({ where: { ingestionStatus: { in: ["PENDING", "PROCESSING"] } } }),
      prisma.securityEvent.count({ where: { severity: { in: ["HIGH", "CRITICAL"] } } }),
    ]);

    return ok({
      users: { total: userCount, active: activeUsers },
      library: { documents: docCount, failed: failedDocs, pending: pendingDocs, media: mediaCount },
      credits: {
        purchased: revenueAgg._sum.amount ?? 0,
        used: Math.abs(usageAgg._sum.amount ?? 0),
      },
      security: { highSeverityEvents: securityHigh },
    });
  });
}
