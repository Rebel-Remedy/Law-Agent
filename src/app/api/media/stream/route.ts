import fs from "fs";
import { stat } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/api";
import { verifySignedMediaToken } from "@/lib/signed-url";
import { logSecurityEvent } from "@/lib/security";

// Streams private media ONLY via a valid, unexpired signed token. Never exposes
// raw file paths or permanent URLs. Supports HTTP range requests.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  if (!token) return fail(400, "Missing token");

  const payload = verifySignedMediaToken(token);
  if (!payload) {
    await logSecurityEvent({
      eventType: "media_signed_url_invalid",
      severity: "MEDIUM",
    });
    return fail(403, "Invalid or expired link");
  }

  const media = await prisma.mediaAsset.findUnique({ where: { id: payload.mediaId } });
  if (!media || !media.playbackEnabled || media.state === "DISABLED") {
    return fail(403, "Playback unavailable");
  }

  let fileStat;
  try {
    fileStat = await stat(media.filePathPrivate);
  } catch {
    return fail(404, "Media file missing");
  }

  await logSecurityEvent({
    eventType: "media_access",
    userId: payload.userId,
    metadata: { mediaId: media.id },
  });

  const contentType =
    media.mediaType === "video" ? "video/mp4" : "audio/mpeg";
  const range = req.headers.get("range");
  const total = fileStat.size;

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    const start = match ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? parseInt(match[2], 10) : total - 1;
    const chunkSize = end - start + 1;
    const stream = fs.createReadStream(media.filePathPrivate, { start, end });
    return new Response(stream as unknown as ReadableStream, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunkSize),
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const stream = fs.createReadStream(media.filePathPrivate);
  return new Response(stream as unknown as ReadableStream, {
    status: 200,
    headers: {
      "Content-Length": String(total),
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
    },
  });
}
