import crypto from "crypto";
import { env } from "./env";

// Time-limited, signed media playback tokens. We never expose permanent raw
// file URLs or filesystem paths to clients; instead a short-lived signed token
// authorizes streaming through the backend route.

export interface SignedMediaPayload {
  mediaId: string;
  userId: string;
  start?: number;
  end?: number;
  exp: number;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function sign(data: string): string {
  return b64url(
    crypto.createHmac("sha256", env.signedUrlSecret).update(data).digest(),
  );
}

export function createSignedMediaToken(
  payload: Omit<SignedMediaPayload, "exp">,
  ttlSeconds = env.signedUrlTtlSeconds,
): string {
  const full: SignedMediaPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = b64url(JSON.stringify(full));
  return `${body}.${sign(body)}`;
}

export function verifySignedMediaToken(
  token: string,
): SignedMediaPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  // constant-time compare
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(),
    ) as SignedMediaPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
