import { prisma } from "./prisma";

export interface LibraryHit {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  fileName: string;
  jurisdiction: string | null;
  topic: string | null;
  state: string;
  pageNumber: number | null;
  sectionHeading: string | null;
  chunkText: string;
  similarity: number;
}

export interface MediaHit {
  segmentId: string;
  mediaId: string;
  mediaTitle: string;
  mediaType: string;
  startTime: number;
  endTime: number;
  transcriptText: string;
  similarity: number;
  playbackEnabled: boolean;
}

function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export type ConfidenceLabel =
  | "Strong internal match"
  | "Partial internal match"
  | "No reliable internal match";

// Cosine-similarity thresholds tuned for OpenAI text-embedding-3-small, whose
// related-content similarities typically fall in the 0.35–0.7 range (lower than
// the [0,1] intuition suggests). Adjust if you switch embedding models.
export const STRONG_THRESHOLD = 0.55;
export const PARTIAL_THRESHOLD = 0.38;
export const CITATION_MIN_SIMILARITY = 0.35;

export function labelConfidence(hits: LibraryHit[]): ConfidenceLabel {
  if (hits.length === 0) return "No reliable internal match";
  const top = hits[0].similarity;
  if (top >= STRONG_THRESHOLD) return "Strong internal match";
  if (top >= PARTIAL_THRESHOLD) return "Partial internal match";
  return "No reliable internal match";
}

export async function searchLibrary(
  embedding: number[],
  opts: { topK?: number; jurisdiction?: string | null } = {},
): Promise<LibraryHit[]> {
  const topK = opts.topK ?? 6;
  const vec = toVectorLiteral(embedding);

  // Cosine distance via pgvector `<=>`; similarity = 1 - distance.
  // Only retrieve from sources that are TRUSTED or OUTDATED (never DRAFT/DISABLED).
  const rows = await prisma.$queryRawUnsafe<
    {
      chunk_id: string;
      document_id: string;
      title: string | null;
      file_name: string;
      jurisdiction: string | null;
      topic: string | null;
      state: string;
      page_number: number | null;
      section_heading: string | null;
      chunk_text: string;
      distance: number;
    }[]
  >(
    `SELECT c.id AS chunk_id, c."documentId" AS document_id, d.title, d."fileName" AS file_name,
            d.jurisdiction, d.topic, d.state, c."pageNumber" AS page_number,
            c."sectionHeading" AS section_heading, c."chunkText" AS chunk_text,
            (c.embedding <=> $1::vector) AS distance
     FROM "DocumentChunk" c
     JOIN "Document" d ON d.id = c."documentId"
     WHERE c.embedding IS NOT NULL
       AND d.state IN ('TRUSTED','OUTDATED')
       AND d."ingestionStatus" = 'COMPLETED'
     ORDER BY c.embedding <=> $1::vector
     LIMIT ${topK}`,
    vec,
  );

  return rows.map((r) => ({
    chunkId: r.chunk_id,
    documentId: r.document_id,
    documentTitle: r.title ?? r.file_name,
    fileName: r.file_name,
    jurisdiction: r.jurisdiction,
    topic: r.topic,
    state: r.state,
    pageNumber: r.page_number,
    sectionHeading: r.section_heading,
    chunkText: r.chunk_text,
    similarity: 1 - r.distance,
  }));
}

export async function searchMedia(
  embedding: number[],
  opts: { topK?: number } = {},
): Promise<MediaHit[]> {
  const topK = opts.topK ?? 3;
  const vec = toVectorLiteral(embedding);

  const rows = await prisma.$queryRawUnsafe<
    {
      segment_id: string;
      media_id: string;
      title: string | null;
      media_type: string;
      start_time: number;
      end_time: number;
      transcript_text: string;
      playback_enabled: boolean;
      distance: number;
    }[]
  >(
    `SELECT s.id AS segment_id, s."mediaId" AS media_id, m.title, m."mediaType" AS media_type,
            s."startTimeSeconds" AS start_time, s."endTimeSeconds" AS end_time,
            s."transcriptText" AS transcript_text, m."playbackEnabled" AS playback_enabled,
            (s.embedding <=> $1::vector) AS distance
     FROM "MediaTranscriptSegment" s
     JOIN "MediaAsset" m ON m.id = s."mediaId"
     WHERE s.embedding IS NOT NULL
       AND m.state IN ('TRUSTED','OUTDATED')
       AND m."ingestionStatus" = 'COMPLETED'
     ORDER BY s.embedding <=> $1::vector
     LIMIT ${topK}`,
    vec,
  );

  return rows.map((r) => ({
    segmentId: r.segment_id,
    mediaId: r.media_id,
    mediaTitle: r.title ?? "Untitled media",
    mediaType: r.media_type,
    startTime: r.start_time,
    endTime: r.end_time,
    transcriptText: r.transcript_text,
    similarity: 1 - r.distance,
    playbackEnabled: r.playback_enabled,
  }));
}

// Persist an embedding onto a chunk/segment row (raw SQL because Prisma has no
// native vector type).
export async function setChunkEmbedding(chunkId: string, embedding: number[]) {
  await prisma.$executeRawUnsafe(
    `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
    toVectorLiteral(embedding),
    chunkId,
  );
}

export async function setSegmentEmbedding(segmentId: string, embedding: number[]) {
  await prisma.$executeRawUnsafe(
    `UPDATE "MediaTranscriptSegment" SET embedding = $1::vector WHERE id = $2`,
    toVectorLiteral(embedding),
    segmentId,
  );
}
