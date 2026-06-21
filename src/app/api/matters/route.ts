export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().min(1).max(160),
  legalTopic: z.string().max(120).optional(),
  jurisdiction: z.string().max(120).optional(),
  urgencyLevel: z.string().max(40).optional(),
  summary: z.string().max(4000).optional(),
  conversationId: z.string().optional(),
});

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const matters = await prisma.matter.findMany({
      where: { userId: user.id, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { conversations: true } } },
    });
    return ok({ matters });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const input = createSchema.parse(await req.json());
    const matter = await prisma.matter.create({
      data: {
        userId: user.id,
        title: input.title,
        legalTopic: input.legalTopic,
        jurisdiction: input.jurisdiction,
        urgencyLevel: input.urgencyLevel,
        summary: input.summary,
      },
    });
    if (input.conversationId) {
      await prisma.conversation.updateMany({
        where: { id: input.conversationId, userId: user.id },
        data: { matterId: matter.id },
      });
    }
    return ok({ matter });
  });
}
