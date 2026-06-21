import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { adjustCredits } from "@/lib/credits";
import { logAdminAction } from "@/lib/security";
import { z } from "zod";

const patchSchema = z.object({
  action: z.enum(["adjust_credits", "set_status", "extend_expiration"]),
  amount: z.number().int().optional(),
  note: z.string().max(500).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "DELETED"]).optional(),
  promo: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const input = patchSchema.parse(await req.json());

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return fail(404, "User not found");

    if (input.action === "adjust_credits") {
      if (typeof input.amount !== "number" || input.amount === 0)
        return fail(400, "amount required");
      const balanceAfter = await adjustCredits({
        userId: id,
        amount: input.amount,
        type: input.promo ? "PROMO" : "ADMIN_ADJUSTMENT",
        source: `admin:${admin.id}`,
        adminNote: input.note,
        expiresAt: input.promo
          ? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
          : undefined,
      });
      await logAdminAction({
        adminUserId: admin.id,
        action: "adjust_credits",
        targetType: "user",
        targetId: id,
        afterValue: { amount: input.amount, balanceAfter, note: input.note },
      });
      return ok({ ok: true, balanceAfter });
    }

    if (input.action === "set_status") {
      if (!input.status) return fail(400, "status required");
      await prisma.user.update({ where: { id }, data: { status: input.status } });
      await logAdminAction({
        adminUserId: admin.id,
        action: "set_status",
        targetType: "user",
        targetId: id,
        beforeValue: { status: target.status },
        afterValue: { status: input.status },
      });
      return ok({ ok: true });
    }

    return fail(400, "Unsupported action");
  });
}
