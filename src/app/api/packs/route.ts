import { prisma } from "@/lib/prisma";
import { ok, handle } from "@/lib/api";
import { stripeEnabled } from "@/lib/stripe";

export async function GET() {
  return handle(async () => {
    const packs = await prisma.creditPack.findMany({
      where: { active: true },
      orderBy: { priceCents: "asc" },
    });
    return ok({ packs, stripeEnabled });
  });
}
