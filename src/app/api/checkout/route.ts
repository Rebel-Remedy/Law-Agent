import { prisma } from "@/lib/prisma";
import { ok, fail, handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { checkoutSchema } from "@/lib/validation";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { adjustCredits } from "@/lib/credits";
import { env } from "@/lib/env";
import { logSecurityEvent } from "@/lib/security";

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser();
    const { packSlug } = checkoutSchema.parse(await req.json());

    const pack = await prisma.creditPack.findUnique({ where: { slug: packSlug } });
    if (!pack || !pack.active) return fail(404, "Credit pack not found");

    if (!stripeEnabled) {
      // MOCK checkout: grant credits immediately so the credit flow is fully
      // testable without Stripe. Clearly recorded as a mock purchase.
      const expiresAt = new Date(Date.now() + pack.validityDays * 24 * 60 * 60 * 1000);
      await adjustCredits({
        userId: user.id,
        amount: pack.credits,
        type: "PURCHASE",
        source: `mock_${pack.slug}`,
        stripePaymentId: `mock_${Date.now()}`,
        expiresAt,
      });
      await logSecurityEvent({
        eventType: "mock_purchase",
        userId: user.id,
        metadata: { packSlug, credits: pack.credits },
      });
      return ok({ mock: true, url: `/dashboard?purchase=success&mock=1` });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: pack.currency,
            unit_amount: pack.priceCents,
            product_data: {
              name: pack.name,
              description: `${pack.credits} website credits (valid ${pack.validityDays} days)`,
            },
          },
        },
      ],
      success_url: `${env.appUrl}/dashboard?purchase=success`,
      cancel_url: `${env.appUrl}/pricing?purchase=cancelled`,
      client_reference_id: user.id,
      metadata: {
        userId: user.id,
        packSlug: pack.slug,
        credits: String(pack.credits),
        validityDays: String(pack.validityDays),
      },
    });

    return ok({ url: session.url });
  });
}
