import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { createSignedMediaToken } from "@/lib/signed-url";
import { env } from "@/lib/env";
import { z } from "zod";

const schema = z.object({
  mediaId: z.string(),
  start: z.number().optional(),
  end: z.number().optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const { mediaId, start, end } = schema.parse(await req.json());

    const media = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
    if (!media) return fail(404, "Media not found");
    if (!media.playbackEnabled || media.state === "DISABLED") {
      return fail(403, "Playback disabled for this media");
    }

    const token = createSignedMediaToken({ mediaId, userId: user.id, start, end });
    return ok({
      url: `/api/media/stream?token=${encodeURIComponent(token)}`,
      expiresInSeconds: env.signedUrlTtlSeconds,
      title: media.title,
      start,
      end,
    });
  });
}
