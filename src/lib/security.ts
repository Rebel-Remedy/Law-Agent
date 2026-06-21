import { headers } from "next/headers";
import { prisma } from "./prisma";
import type { SecuritySeverity } from "@prisma/client";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

export async function getUserAgent(): Promise<string> {
  const h = await headers();
  return h.get("user-agent") ?? "unknown";
}

export async function logSecurityEvent(params: {
  eventType: string;
  severity?: SecuritySeverity;
  userId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.securityEvent.create({
      data: {
        eventType: params.eventType,
        severity: params.severity ?? "INFO",
        userId: params.userId ?? null,
        ipAddress: await getClientIp(),
        userAgent: await getUserAgent(),
        metadata: params.metadata ? (params.metadata as object) : undefined,
      },
    });
  } catch {
    // never let logging break the request path
  }
}

export async function logAdminAction(params: {
  adminUserId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  beforeValue?: unknown;
  afterValue?: unknown;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminUserId: params.adminUserId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        beforeValue: params.beforeValue as object | undefined,
        afterValue: params.afterValue as object | undefined,
        ipAddress: await getClientIp(),
      },
    });
  } catch {
    // swallow
  }
}

// Simple in-memory sliding-window rate limiter. Suitable for single-instance
// MVP; replace with Redis/Upstash for horizontal scaling.
const buckets = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    const retryAfterMs = windowMs - (now - arr[0]);
    buckets.set(key, arr);
    return { allowed: false, remaining: 0, retryAfterMs };
  }
  arr.push(now);
  buckets.set(key, arr);
  return { allowed: true, remaining: limit - arr.length, retryAfterMs: 0 };
}
