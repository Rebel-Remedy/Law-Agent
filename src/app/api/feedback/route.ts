import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { logSecurityEvent } from "@/lib/security";
import { z } from "zod";

const schema = z.object({
  messageId: z.string(),
  type: z.enum(["report", "thumbs_up", "thumbs_down"]),
});

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const { messageId, type } = schema.parse(await req.json());

    // Verify the message belongs to the user's conversation.
    const msg = await prisma.message.findUnique({
      where: { id: messageId },
      include: { conversation: true },
    });
    if (!msg || msg.conversation.userId !== user.id) return fail(404, "Not found");

    if (type === "report") {
      await prisma.message.update({
        where: { id: messageId },
        data: { flaggedForReview: true },
      });
      await logSecurityEvent({
        eventType: "answer_reported",
        severity: "LOW",
        userId: user.id,
        metadata: { messageId },
      });
    }
    return ok({ ok: true });
  });
}
