import { PrismaClient } from "@prisma/client";
import { ingestDocument, ingestMedia } from "../src/lib/ingest";

const prisma = new PrismaClient();

// Ingests all PENDING documents and media, then marks them TRUSTED so they are
// retrievable. Useful right after seeding.
async function main() {
  const docs = await prisma.document.findMany({
    where: { ingestionStatus: { in: ["PENDING", "FAILED"] } },
  });
  for (const d of docs) {
    process.stdout.write(`Ingesting document ${d.fileName}... `);
    try {
      await ingestDocument(d.id);
      await prisma.document.update({ where: { id: d.id }, data: { state: "TRUSTED" } });
      console.log("ok");
    } catch (e) {
      console.log("FAILED:", e instanceof Error ? e.message : e);
    }
  }

  const media = await prisma.mediaAsset.findMany({
    where: { ingestionStatus: { in: ["PENDING", "FAILED"] } },
  });
  for (const m of media) {
    process.stdout.write(`Ingesting media ${m.fileName}... `);
    try {
      await ingestMedia(m.id);
      await prisma.mediaAsset.update({ where: { id: m.id }, data: { state: "TRUSTED" } });
      console.log("ok");
    } catch (e) {
      console.log("FAILED:", e instanceof Error ? e.message : e);
    }
  }

  console.log("Ingestion run complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
