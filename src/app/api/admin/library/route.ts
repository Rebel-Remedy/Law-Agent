export const dynamic = "force-dynamic";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { env } from "@/lib/env";
import { classifyExt, privatePathFor } from "@/lib/ingest";
import { logAdminAction } from "@/lib/security";

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const [documents, media] = await Promise.all([
      prisma.document.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { chunks: true } } },
      }),
      prisma.mediaAsset.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { segments: true } } },
      }),
    ]);
    return ok({ documents, media });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail(400, "file is required");

    const title = (form.get("title") as string) || file.name;
    const topic = (form.get("topic") as string) || undefined;
    const jurisdiction = (form.get("jurisdiction") as string) || undefined;
    const sourceType = (form.get("sourceType") as string) || undefined;

    const kind = classifyExt(file.name);
    if (kind === "unknown") return fail(400, "Unsupported file type");

    // Persist to PRIVATE storage (outside the public web root).
    const dest = privatePathFor(env.privateStorageDir, kind, file.name);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    const buf = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(dest, buf);

    if (kind === "audio" || kind === "video") {
      const media = await prisma.mediaAsset.create({
        data: {
          fileName: file.name,
          filePathPrivate: dest,
          mediaType: kind,
          title,
          topicTags: topic ? [topic] : [],
          jurisdictionTags: jurisdiction ? [jurisdiction] : [],
          state: "DRAFT",
        },
      });
      await logAdminAction({
        adminUserId: admin.id,
        action: "upload_media",
        targetType: "media",
        targetId: media.id,
      });
      return ok({ kind: "media", id: media.id });
    }

    const doc = await prisma.document.create({
      data: {
        fileName: file.name,
        filePathPrivate: dest,
        fileType: kind === "image" ? "image" : "document",
        title,
        topic,
        jurisdiction,
        sourceType,
        state: "DRAFT",
      },
    });
    await logAdminAction({
      adminUserId: admin.id,
      action: "upload_document",
      targetType: "document",
      targetId: doc.id,
    });
    return ok({ kind: "document", id: doc.id });
  });
}
