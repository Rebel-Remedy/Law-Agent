import { prisma } from "./prisma";
import { env } from "./env";
import type { CreditTransactionType, Prisma, User } from "@prisma/client";

export class InsufficientCreditsError extends Error {
  constructor() {
    super("Insufficient credits");
  }
}

export async function ensureCreditAccount(userId: string) {
  return prisma.creditAccount.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

export async function getBalance(userId: string): Promise<number> {
  const acct = await prisma.creditAccount.findUnique({ where: { userId } });
  return acct?.currentBalance ?? 0;
}

// Admins never consume credits.
export function isUnmetered(user: Pick<User, "role">): boolean {
  return user.role === "ADMIN";
}

interface AdjustParams {
  userId: string;
  amount: number; // positive add, negative deduct
  type: CreditTransactionType;
  source?: string;
  stripePaymentId?: string;
  expiresAt?: Date | null;
  adminNote?: string;
  tx?: Prisma.TransactionClient;
}

async function adjustWithClient(client: Prisma.TransactionClient, p: AdjustParams) {
  const acct = await client.creditAccount.upsert({
    where: { userId: p.userId },
    update: {},
    create: { userId: p.userId },
  });

  const newBalance = acct.currentBalance + p.amount;
  if (newBalance < 0) throw new InsufficientCreditsError();

  await client.creditAccount.update({
    where: { userId: p.userId },
    data: {
      currentBalance: newBalance,
      lifetimeCreditsPurchased:
        p.amount > 0 && (p.type === "PURCHASE")
          ? { increment: p.amount }
          : undefined,
      lifetimeCreditsUsed:
        p.amount < 0 && p.type === "USAGE"
          ? { increment: Math.abs(p.amount) }
          : undefined,
    },
  });

  await client.creditTransaction.create({
    data: {
      userId: p.userId,
      type: p.type,
      amount: p.amount,
      balanceAfter: newBalance,
      source: p.source,
      stripePaymentId: p.stripePaymentId,
      expiresAt: p.expiresAt ?? null,
      adminNote: p.adminNote,
    },
  });

  return newBalance;
}

export async function adjustCredits(p: AdjustParams): Promise<number> {
  if (p.tx) return adjustWithClient(p.tx, p);
  return prisma.$transaction((tx) => adjustWithClient(tx, p));
}

// Grants the one-time free allowance. Returns true if granted, false if the
// user was already granted (idempotent / abuse-resistant).
export async function grantFreeCreditsOnce(userId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user || user.freeCreditGranted) return false;

    const amount = await getFreeCreditAmount();
    await tx.user.update({
      where: { id: userId },
      data: { freeCreditGranted: true },
    });
    await adjustWithClient(tx, {
      userId,
      amount,
      type: "FREE_GRANT",
      source: "free_first_time",
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    });
    return true;
  });
}

export async function getFreeCreditAmount(): Promise<number> {
  const setting = await prisma.siteSetting.findUnique({
    where: { key: "free_credit_amount" },
  });
  if (setting && typeof setting.value === "number") return setting.value;
  return env.freeCreditAmount;
}

export async function freeCreditsEnabled(): Promise<boolean> {
  const setting = await prisma.siteSetting.findUnique({
    where: { key: "free_credits_enabled" },
  });
  if (setting && typeof setting.value === "boolean") return setting.value;
  return true;
}

// Deducts credits for a usage event, recording the message as source.
export async function deductForUsage(
  userId: string,
  amount: number,
  messageId: string,
  tx?: Prisma.TransactionClient,
): Promise<number> {
  return adjustCredits({
    userId,
    amount: -Math.abs(amount),
    type: "USAGE",
    source: messageId,
    tx,
  });
}
