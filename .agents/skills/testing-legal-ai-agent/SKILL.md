---
name: testing-legal-ai-agent
description: Test the Self-Help Legal AI Agent end-to-end (auth, library-first chat with citations, credit metering, mock Stripe purchase, admin console, safety logging). Use when verifying UI or API changes to this app.
---

# Testing the Self-Help Legal AI Agent

This app runs **fully in mock mode** with no API keys (OpenAI, Stripe, external search, email all fall back to deterministic mocks). That makes the retrieval/citation/credit/safety machinery testable end-to-end, but the **answer body is a canned template** — always state this caveat in reports (model prose is not exercised without `OPENAI_API_KEY`).

## Devin Secrets Needed
- None for local mock-mode testing. To exercise real model output you would need `OPENAI_API_KEY`; for live payments `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`.

## Environment bring-up
1. DB: `docker start legalai-pg || docker run -d --name legalai-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=legalai -p 5432:5432 pgvector/pgvector:pg16`
2. `cp -n .env.example .env` (defaults are mock mode).
3. `npx prisma migrate deploy && npm run db:seed && npm run db:ingest` (ingest is required or library search returns nothing — docs must be `ingestionStatus=COMPLETED` and `state IN (TRUSTED,OUTDATED)`).
4. `npm run dev` → http://localhost:3000

## Seeded logins
- Admin (unmetered): `admin@legal-ai-agent.local` / `Admin12345!`
- User (5 free credits): `user@legal-ai-agent.local` / `User12345!`

## Reset demo state for a clean recording
Balance/conversations accumulate across runs. Reset the demo user with a one-off tsx script using the real schema field names (note: `CreditAccount` uses `currentBalance`, `lifetimeCreditsPurchased`, `lifetimeCreditsUsed`; `CreditTransaction` relates via `userId`, NOT an `account` relation):
```ts
await p.message.deleteMany({ where: { conversation: { userId } } });
await p.conversation.deleteMany({ where: { userId } });
await p.matter.deleteMany({ where: { userId } });
await p.creditTransaction.deleteMany({ where: { userId } });
await p.creditAccount.update({ where: { userId }, data: { currentBalance: 5, lifetimeCreditsPurchased: 0, lifetimeCreditsUsed: 0 } });
```
Run with `npx tsx scripts/<file>.ts`. Reload the page (state is server-rendered).

## Primary flows to verify (adversarial)
1. **Library-first + metering** (`/chat`): set Jurisdiction + Legal topic, ask a question that matches a seeded doc (e.g. landlord/tenant repair). Expect badge **"Partial internal match"** (NOT "No reliable internal match"), a **"Library: ..."** entry in the right Sources panel, footer "2 credits", and header balance drop by the cost. A broken retrieval shows no library citation / "No reliable internal match".
2. **Mock purchase** (`/dashboard`): Buy a pack → alert "Mock purchase complete"; balance increases by the pack's credit count.
3. **Admin unmetered + safety**: as admin, dashboard shows "Unlimited / Admin — no charge". Send a prohibited request as a user ("hide assets / destroy evidence") → admin **Security & logs** tab shows `prohibited_request` / HIGH and it appears under Flagged conversations. **Library & ingestion** tab shows docs COMPLETED with chunk counts.

## Gotchas
- The retrieval similarity thresholds in `src/lib/retrieval.ts` are tuned for `text-embedding-3-small` (Strong 0.55 / Partial 0.38; citations shown ≥0.35). Mock embeddings land around ~0.45 → "Partial internal match". If you change the embedding model or thresholds, re-check that the demo query still produces a library citation.
- The page header scrolls out of view in `/chat` after a long answer; navigate via the URL bar (e.g. `/dashboard`) instead of clicking header links when scrolled down.
- Native `<select>` dropdowns: click to open, then click the option; the annotated DOM `selectedindex` confirms the choice.
- Admin role gates `/admin` and admin API routes (non-admin → 403). The "Admin" nav link only appears for admin sessions.
