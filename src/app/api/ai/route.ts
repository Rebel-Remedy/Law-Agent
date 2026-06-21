import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { aiRequestSchema } from "@/lib/validation";
import { runAgent } from "@/lib/agent";
import { rateLimit, getClientIp } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();

    // Per-user + per-IP rate limiting on the AI endpoint.
    const ip = await getClientIp();
    const rl = rateLimit(`ai:${user.id}`, 20, 60 * 1000);
    rateLimit(`ai-ip:${ip}`, 40, 60 * 1000);
    if (!rl.allowed) return fail(429, "Rate limit exceeded. Please slow down.");

    const body = await req.json();
    const input = aiRequestSchema.parse(body);

    // Resolve or create the conversation (ownership enforced).
    let conversationId = input.conversationId;
    if (conversationId) {
      const convo = await prisma.conversation.findUnique({
        where: { id: conversationId },
      });
      if (!convo || convo.userId !== user.id) {
        return fail(403, "Conversation not found");
      }
    } else {
      const convo = await prisma.conversation.create({
        data: {
          userId: user.id,
          matterId: input.matterId,
          title: input.message.slice(0, 60),
        },
      });
      conversationId = convo.id;
    }

    // Persist the user's message.
    await prisma.message.create({
      data: {
        conversationId,
        role: "USER",
        content: input.message,
      },
    });

    const result = await runAgent({
      user,
      conversationId,
      message: input.message,
      jurisdiction: input.jurisdiction,
      legalTopic: input.legalTopic,
      goal: input.goal,
      deadline: input.deadline,
      interactionType: input.interactionType,
    });

    return ok({ conversationId, ...result });
  });
}
