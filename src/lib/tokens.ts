import crypto from "crypto";
import { prisma } from "./prisma";

export type TokenType = "EMAIL_VERIFY" | "PASSWORD_RESET";

export async function createToken(
  userId: string,
  type: TokenType,
  ttlMs = 24 * 60 * 60 * 1000,
): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.verificationToken.create({
    data: {
      userId,
      token,
      type,
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });
  return token;
}

export async function consumeToken(token: string, type: TokenType) {
  const record = await prisma.verificationToken.findUnique({ where: { token } });
  if (!record) return null;
  if (record.type !== type) return null;
  if (record.usedAt) return null;
  if (record.expiresAt < new Date()) return null;
  await prisma.verificationToken.update({
    where: { token },
    data: { usedAt: new Date() },
  });
  return record;
}
