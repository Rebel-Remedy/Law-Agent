import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

const PRIVATE_DIR =
  process.env.PRIVATE_STORAGE_DIR || path.join(process.cwd(), ".private-library");

const SAMPLE_DOC = `Self-Help Guide: Landlord/Tenant Repair and Habitability Issues

Overview
Tenants generally have a right to a habitable rental unit. When a landlord fails to make necessary repairs, tenants usually must follow specific notice steps before pursuing remedies. Local and state rules vary, so always verify your jurisdiction's requirements.

Notice Requirements
Most jurisdictions require the tenant to give the landlord written notice describing the problem and a reasonable time to fix it. Keep a dated copy of every notice. Some areas require certified mail.

Documenting the Problem
Take dated photos and videos. Keep a written log of when the problem started, each time you contacted the landlord, and the landlord's response. Save receipts for any related expenses.

Deadlines and Risk Warning
Do not withhold rent without first verifying your state's rules. Improper rent withholding can lead to eviction. Verify all notice periods and deadlines with your local court or housing authority.

Self-Help Route
Step 1: Confirm your local notice requirements.
Step 2: Gather and organize evidence.
Step 3: Send written notice and keep proof.
Step 4: Track all deadlines.
Step 5: Contact local housing/code enforcement if appropriate.
Step 6: Prepare for small claims or court self-help if the issue is unresolved.

When to Seek Help
For lockouts, utility shutoffs, retaliation, or eviction threats, contact a local legal aid organization, tenant union, or attorney promptly because these are time-sensitive.

This is legal information, not legal advice.`;

const SAMPLE_DOC_2 = `Self-Help Guide: Small Claims Debt Disputes

Overview
Small claims court provides a low-cost forum to resolve disputes under a dollar limit that varies by jurisdiction. You typically do not need a lawyer.

Before You File
Send a written demand letter stating the amount owed, the reason, and a deadline to respond. Keep proof of mailing.

Filing
Find your local small claims court, confirm the filing fee, and obtain the correct claim form. Confirm the statute of limitations for your type of claim.

Preparing Evidence
Organize contracts, invoices, receipts, messages, and a clear timeline. Bring copies for the court and the other party.

Deadlines
Confirm the response/service deadlines and your hearing date with the court. Missing a deadline can forfeit your case.

This is legal information, not legal advice.`;

async function main() {
  // Site settings
  await prisma.siteSetting.upsert({
    where: { key: "free_credit_amount" },
    update: {},
    create: { key: "free_credit_amount", value: 5 },
  });
  await prisma.siteSetting.upsert({
    where: { key: "free_credits_enabled" },
    update: {},
    create: { key: "free_credits_enabled", value: true },
  });
  await prisma.siteSetting.upsert({
    where: { key: "external_search_disabled" },
    update: {},
    create: { key: "external_search_disabled", value: false },
  });

  // Credit packs
  const packs = [
    { slug: "basic-30", name: "Basic Pack", credits: 30, priceCents: 1500 },
    { slug: "standard-60", name: "Standard Pack", credits: 60, priceCents: 2700 },
    { slug: "heavy-120", name: "Heavy Use Pack", credits: 120, priceCents: 4900 },
  ];
  for (const p of packs) {
    await prisma.creditPack.upsert({
      where: { slug: p.slug },
      update: { name: p.name, credits: p.credits, priceCents: p.priceCents },
      create: { ...p, validityDays: 365, description: `${p.credits} credits, valid 12 months.` },
    });
  }

  // Admin user (no credits required)
  const adminEmail = "admin@legal-ai-agent.local";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash("Admin12345!", 12),
      role: "ADMIN",
      emailVerified: new Date(),
      termsAcceptedAt: new Date(),
      privacyAcceptedAt: new Date(),
      profile: { create: { displayName: "Site Owner" } },
      creditAccount: { create: {} },
    },
  });

  // Sample free user (verified, with free credits)
  const userEmail = "user@legal-ai-agent.local";
  const existingUser = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!existingUser) {
    const user = await prisma.user.create({
      data: {
        email: userEmail,
        passwordHash: await bcrypt.hash("User12345!", 12),
        role: "USER",
        emailVerified: new Date(),
        freeCreditGranted: true,
        termsAcceptedAt: new Date(),
        privacyAcceptedAt: new Date(),
        profile: { create: { displayName: "Test User", state: "KS", country: "US" } },
        creditAccount: { create: { currentBalance: 5 } },
      },
    });
    await prisma.creditTransaction.create({
      data: {
        userId: user.id,
        type: "FREE_GRANT",
        amount: 5,
        balanceAfter: 5,
        source: "seed_free_grant",
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // Sample library documents written to PRIVATE storage (outside web root).
  const docsDir = path.join(PRIVATE_DIR, "document");
  await fs.mkdir(docsDir, { recursive: true });

  const samples = [
    { name: "landlord-tenant-repairs.txt", text: SAMPLE_DOC, topic: "landlord/tenant", jurisdiction: "US" },
    { name: "small-claims-debt.txt", text: SAMPLE_DOC_2, topic: "small claims", jurisdiction: "US" },
  ];
  for (const s of samples) {
    const existing = await prisma.document.findFirst({ where: { fileName: s.name } });
    if (existing) continue;
    const dest = path.join(docsDir, s.name);
    await fs.writeFile(dest, s.text);
    await prisma.document.create({
      data: {
        fileName: s.name,
        filePathPrivate: dest,
        fileType: "document",
        title: s.name.replace(/-/g, " ").replace(".txt", ""),
        topic: s.topic,
        jurisdiction: s.jurisdiction,
        sourceType: "self_help_guide",
        state: "DRAFT",
        ingestionStatus: "PENDING",
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log("Seed complete.");
  // eslint-disable-next-line no-console
  console.log(`Admin login: ${adminEmail} / Admin12345!`);
  // eslint-disable-next-line no-console
  console.log(`User login:  ${userEmail} / User12345!`);
  // eslint-disable-next-line no-console
  console.log(`Admin id: ${admin.id}`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
