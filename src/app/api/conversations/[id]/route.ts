import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const convo = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          include: { citations: true },
        },
        matter: true,
      },
    });
    if (!convo || convo.userId !== user.id) return fail(404, "Not found");
    return ok({ conversation: convo });
  });
}
