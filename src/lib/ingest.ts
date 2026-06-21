import fs from "fs/promises";
import crypto from "crypto";
import path from "path";
import { prisma } from "./prisma";
import { createEmbeddings, transcribeAudio } from "./openai";
import { setChunkEmbedding, setSegmentEmbedding } from "./retrieval";

const DOC_EXTS = new Set([".pdf", ".doc", ".docx", ".txt", ".md", ".html", ".htm", ".csv"]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".gif"]);
const AUDIO_EXTS = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"]);
const VIDEO_EXTS = new Set([".mp4", ".mov", ".mkv", ".webm", ".avi"]);

export type AssetKind = "document" | "image" | "audio" | "video" | "unknown";

export function classifyExt(fileName: string): AssetKind {
  const ext = path.extname(fileName).toLowerCase();
  if (DOC_EXTS.has(ext)) return "document";
  if (IMAGE_EXTS.has(ext)) return "image";
  if (AUDIO_EXTS.has(ext)) return "audio";
  if (VIDEO_EXTS.has(ext)) return "video";
  return "unknown";
}

export async function checksumFile(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extractText(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".txt" || ext === ".md" || ext === ".csv") {
    return fs.readFile(filePath, "utf8");
  }
  if (ext === ".html" || ext === ".htm") {
    return stripHtml(await fs.readFile(filePath, "utf8"));
  }
  if (ext === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(await fs.readFile(filePath)) });
    const result = await parser.getText();
    await parser.destroy();
    const text = result.text?.trim() ?? "";
    if (text.length > 0) return text;
    // Scanned PDF with no text layer -> would require OCR.
    return "[OCR REQUIRED] This PDF appears to be scanned with no extractable text. Configure an OCR engine (e.g. Tesseract) to index it.";
  }
  if (ext === ".docx") {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ path: filePath });
    return res.value;
  }
  if (ext === ".doc") {
    return "[UNSUPPORTED] Legacy .doc format requires conversion to .docx for text extraction.";
  }
  if (IMAGE_EXTS.has(ext)) {
    // OCR placeholder. Wire Tesseract here for production image OCR.
    return "[OCR REQUIRED] Image text extraction requires an OCR engine (e.g. Tesseract).";
  }
  return "";
}

export function chunkText(
  text: string,
  opts: { size?: number; overlap?: number } = {},
): { text: string; start: number; end: number }[] {
  const size = opts.size ?? 1200;
  const overlap = opts.overlap ?? 200;
  const clean = text.replace(/\r/g, "");
  const chunks: { text: string; start: number; end: number }[] = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(start + size, clean.length);
    const slice = clean.slice(start, end).trim();
    if (slice.length > 0) chunks.push({ text: slice, start, end });
    if (end >= clean.length) break;
    start = end - overlap;
  }
  return chunks;
}

// Ingest a document record (text/OCR -> chunk -> embed). Updates status/error.
export async function ingestDocument(documentId: string): Promise<void> {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) throw new Error("Document not found");

  await prisma.document.update({
    where: { id: documentId },
    data: { ingestionStatus: "PROCESSING", ingestionError: null },
  });

  try {
    const text = await extractText(doc.filePathPrivate);
    const checksum = await checksumFile(doc.filePathPrivate);

    // Remove any prior chunks (re-index support).
    await prisma.documentChunk.deleteMany({ where: { documentId } });

    const pieces = chunkText(text);
    if (pieces.length === 0) {
      throw new Error("No extractable text produced any chunks.");
    }

    const embeddings = await createEmbeddings(pieces.map((p) => p.text));
    for (let i = 0; i < pieces.length; i++) {
      const chunk = await prisma.documentChunk.create({
        data: {
          documentId,
          chunkText: pieces[i].text,
          startChar: pieces[i].start,
          endChar: pieces[i].end,
          topicTags: doc.topic ? [doc.topic] : [],
          jurisdictionTags: doc.jurisdiction ? [doc.jurisdiction] : [],
        },
      });
      await setChunkEmbedding(chunk.id, embeddings[i]);
    }

    await prisma.document.update({
      where: { id: documentId },
      data: {
        ingestionStatus: "COMPLETED",
        checksum,
        ingestionError: null,
      },
    });
  } catch (err) {
    await prisma.document.update({
      where: { id: documentId },
      data: {
        ingestionStatus: "FAILED",
        ingestionError: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }
}

// Ingest a media asset (transcribe -> segment -> embed).
export async function ingestMedia(mediaId: string): Promise<void> {
  const media = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
  if (!media) throw new Error("Media not found");

  await prisma.mediaAsset.update({
    where: { id: mediaId },
    data: { ingestionStatus: "PROCESSING", transcriptStatus: "PROCESSING", ingestionError: null },
  });

  try {
    const { segments, text } = await transcribeAudio(media.filePathPrivate);
    await prisma.mediaTranscriptSegment.deleteMany({ where: { mediaId } });

    const segs = segments.length > 0 ? segments : [{ start: 0, end: 0, text }];
    const embeddings = await createEmbeddings(segs.map((s) => s.text));
    for (let i = 0; i < segs.length; i++) {
      const seg = await prisma.mediaTranscriptSegment.create({
        data: {
          mediaId,
          transcriptText: segs[i].text,
          startTimeSeconds: segs[i].start,
          endTimeSeconds: segs[i].end,
          topicTags: media.topicTags,
        },
      });
      await setSegmentEmbedding(seg.id, embeddings[i]);
    }

    const duration = segs.length > 0 ? Math.round(segs[segs.length - 1].end) : null;
    await prisma.mediaAsset.update({
      where: { id: mediaId },
      data: {
        ingestionStatus: "COMPLETED",
        transcriptStatus: "COMPLETED",
        durationSeconds: duration,
        ingestionError: null,
      },
    });
  } catch (err) {
    await prisma.mediaAsset.update({
      where: { id: mediaId },
      data: {
        ingestionStatus: "FAILED",
        transcriptStatus: "FAILED",
        ingestionError: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }
}

// Resolve the private storage path for an uploaded file, keeping it OUTSIDE the
// public web root.
export function privatePathFor(storageDir: string, kind: AssetKind, fileName: string): string {
  const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(storageDir, kind, `${Date.now()}_${safe}`);
}
