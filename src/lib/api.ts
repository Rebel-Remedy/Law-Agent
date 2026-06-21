import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "./session";
import { InsufficientCreditsError } from "./credits";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

// Wraps an API handler with consistent error mapping.
export function handle(fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((err: unknown) => {
    if (err instanceof AuthError) return fail(err.status, err.message);
    if (err instanceof InsufficientCreditsError)
      return fail(402, "Insufficient credits. Please purchase a credit pack.");
    if (err instanceof ZodError)
      return fail(400, "Validation failed", { issues: err.flatten() });
    if (err instanceof Error && err.message === "EMAIL_NOT_VERIFIED")
      return fail(403, "Please verify your email first.");
    // eslint-disable-next-line no-console
    console.error("[api] unhandled error:", err);
    return fail(500, "Internal server error");
  });
}
