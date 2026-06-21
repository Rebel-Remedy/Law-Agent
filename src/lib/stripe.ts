import Stripe from "stripe";
import { env, features } from "./env";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!features.stripeLive) {
    throw new Error("Stripe is not configured (mock mode).");
  }
  if (!stripe) {
    // Omit apiVersion to use the account's default pinned version.
    stripe = new Stripe(env.stripeSecretKey);
  }
  return stripe;
}

export const stripeEnabled = features.stripeLive;
