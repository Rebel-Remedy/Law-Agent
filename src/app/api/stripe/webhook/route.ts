import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { env } from "@/lib/env";
import { adjustCredits } from "@/lib/credits";
import { fail } from "@/lib/api";
import { logSecurityEvent } from "@/lib/security";

// Stripe webhooks require the raw body for signature verification.
export async function POST(req: Request) {
  if (!stripeEnabled) return fail(503, "Stripe not configured");

  const sig = req.headers.get("stripe-signature");
  if (!sig) return fail(400, "Missing signature");
  if (!env.stripeWebhookSecret) return fail(500, "Webhook secret not configured");

  const raw = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, env.stripeWebhookSecret);
  } catch (err) {
    await logSecurityEvent({
      eventType: "stripe_webhook_invalid_signature",
      severity: "HIGH",
      metadata: { message: err instanceof Error ? err.message : "unknown" },
    });
    return fail(400, "Invalid signature");
  }

  // Idempotency: ignore replayed events.
  const seen = await prisma.stripeEvent.findUnique({ where: { id: event.id } });
  if (seen) return Response.json({ received: true, duplicate: true });
  await prisma.stripeEvent.create({ data: { id: event.id, type: event.type } });

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const credits = parseInt(session.metadata?.credits ?? "0", 10);
    const validityDays = parseInt(session.metadata?.validityDays ?? "365", 10);
    const packSlug = session.metadata?.packSlug ?? "unknown";

    if (userId && credits > 0 && session.payment_status === "paid") {
      const expiresAt = new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000);
      await adjustCredits({
        userId,
        amount: credits,
        type: "PURCHASE",
        source: packSlug,
        stripePaymentId: (session.payment_intent as string) ?? session.id,
        expiresAt,
      });
      await logSecurityEvent({
        eventType: "purchase_completed",
        userId,
        metadata: { packSlug, credits },
      });
    }
  }

  return Response.json({ received: true });
}
