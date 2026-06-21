import { z } from "zod";

export const strongPassword = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .regex(/[a-z]/, "Must include a lowercase letter")
  .regex(/[A-Z]/, "Must include an uppercase letter")
  .regex(/[0-9]/, "Must include a number");

export const registerSchema = z.object({
  email: z.string().email(),
  password: strongPassword,
  displayName: z.string().min(1).max(80).optional(),
  acceptTerms: z.literal(true),
});

export const aiRequestSchema = z.object({
  conversationId: z.string().optional(),
  matterId: z.string().optional(),
  message: z.string().min(1).max(8000),
  jurisdiction: z.string().max(120).optional(),
  legalTopic: z.string().max(120).optional(),
  goal: z.string().max(500).optional(),
  deadline: z.string().max(120).optional(),
  interactionType: z
    .enum(["follow_up", "standard", "deep_research", "drafting", "media_search"])
    .default("standard"),
});

export const checkoutSchema = z.object({
  packSlug: z.string().min(1),
});
