export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { logAdminAction } from "@/lib/security";
import { z } from "zod";

const KNOWN_KEYS = [
  "free_credit_amount",
  "free_credits_enabled",
  "external_search_disabled",
  "global_prompt_note",
] as const;

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, unknown> = {};
    for (const s of settings) map[s.key] = s.value;
    return ok({ settings: map, knownKeys: KNOWN_KEYS });
  });
}

const putSchema = z.object({
  key: z.enum(KNOWN_KEYS),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

export async function PUT(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { key, value } = putSchema.parse(await req.json());
    const setting = await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
    await logAdminAction({
      adminUserId: admin.id,
      action: "update_setting",
      targetType: "setting",
      targetId: key,
      afterValue: { value },
    });
    return ok({ setting });
  });
}
