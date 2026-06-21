import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { ingestDocument, ingestMedia } from "@/lib/ingest";
import { logAdminAction } from "@/lib/security";
import { z } from "zod";

const patchSchema = z.object({
  kind: z.enum(["document", "media"]),
  action: z.enum(["ingest", "update", "set_state", "toggle_playback"]),
  title: z.string().optional(),
  topic: z.string().optional(),
  jurisdiction: z.string().optional(),
  state: z.enum(["TRUSTED", "OUTDATED", "DRAFT", "DISABLED"]).optional(),
  playbackEnabled: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const input = patchSchema.parse(await req.json());

    if (input.action === "ingest") {
      // Run synchronously for MVP; for large libraries move to a job queue.
      if (input.kind === "document") await ingestDocument(id);
      else await ingestMedia(id);
      await logAdminAction({
        adminUserId: admin.id,
        action: "ingest",
        targetType: input.kind,
        targetId: id,
      });
      return ok({ ok: true });
    }

    if (input.kind === "document") {
      const doc = await prisma.document.update({
        where: { id },
        data: {
          title: input.title,
          topic: input.topic,
          jurisdiction: input.jurisdiction,
          state: input.state,
        },
      });
      await logAdminAction({
        adminUserId: admin.id,
        action: input.action,
        targetType: "document",
        targetId: id,
        afterValue: { state: doc.state },
      });
      return ok({ document: doc });
    }

    const media = await prisma.mediaAsset.update({
      where: { id },
      data: {
        title: input.title,
        state: input.state,
        playbackEnabled: input.playbackEnabled,
      },
    });
    await logAdminAction({
      adminUserId: admin.id,
      action: input.action,
      targetType: "media",
      targetId: id,
      afterValue: { state: media.state, playbackEnabled: media.playbackEnabled },
    });
    return ok({ media });
  });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const url = new URL(req.url);
    const kind = url.searchParams.get("kind");
    if (kind === "media") {
      await prisma.mediaAsset.delete({ where: { id } });
    } else {
      await prisma.document.delete({ where: { id } });
    }
    await logAdminAction({
      adminUserId: admin.id,
      action: "delete",
      targetType: kind ?? "document",
      targetId: id,
    });
    if (!kind) return fail(400, "kind required");
    return ok({ ok: true });
  });
}
