# Self-Help Legal AI Agent

A secure full-stack web application for a self-help **legal information** AI
assistant. It searches a private, owner-curated library first, cites its sources,
gives structured step-by-step self-help routes, recommends relevant media, warns
about deadlines and high-risk situations, and meters usage with **website
credits** (not user-owned OpenAI credits).

> This software provides legal **information and self-help education only** — not
> legal advice. It is not a law firm and the AI is not an attorney. No
> attorney-client relationship is created.

## Stack

- **Next.js 14** (App Router, TypeScript, Tailwind) — site, app, and API routes
- **PostgreSQL + pgvector** via **Prisma** — data and vector retrieval
- **Auth.js (NextAuth)** — credentials auth, email verification, roles, admin TOTP MFA
- **Stripe** Checkout + webhooks — credit packs (mock mode if no key)
- **OpenAI** (server-side only) — chat, embeddings, transcription (mock mode if no key)

## Mock-first

Every external dependency runs in **mock mode** when its credentials are absent,
so the whole app works end-to-end locally with no API keys:

| Service | Env var | Behavior when blank |
| --- | --- | --- |
| OpenAI | `OPENAI_API_KEY` | Deterministic mock embeddings + structured mock answers |
| Stripe | `STRIPE_SECRET_KEY` | Simulated checkout that grants credits immediately |
| External search | `EXTERNAL_SEARCH_API_KEY` | Returns a "verify official sources" placeholder |
| Email | `SMTP_URL` | Verification / reset links printed to the server console |

## Quick start

```bash
# 1. Postgres 16 + pgvector (Docker)
docker run -d --name legalai-pg -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=legalai -p 5432:5432 pgvector/pgvector:pg16

# 2. Configure
cp .env.example .env            # defaults already run in mock mode
npm install

# 3. Database: migrate, seed demo data, ingest sample library
npx prisma migrate deploy
npm run db:seed
npm run db:ingest

# 4. Run
npm run dev                     # http://localhost:3000
```

### Seeded logins

| Role | Email | Password |
| --- | --- | --- |
| Admin (unmetered) | `admin@legal-ai-agent.local` | `Admin12345!` |
| User (5 free credits) | `user@legal-ai-agent.local` | `User12345!` |

## How the agent works (library-first)

1. Embed the user's question (+ jurisdiction/topic/goal).
2. Search the **private library** (documents + media transcripts) via pgvector
   cosine similarity.
3. Label confidence: **Strong / Partial / No reliable** internal match.
4. Use **external search only** when the library is insufficient, the user asks,
   or current law/forms/deadlines must be verified — and only if an admin hasn't
   disabled it.
5. Build a prompt that treats all retrieved text as **untrusted DATA** (prompt-
   injection defense), with backend safety directives (high-risk / prohibited).
6. Generate the structured answer, persist message + citations, and **deduct
   credits atomically**.

## Security model

- Backend-only API keys; auth + credit balance checked before every AI call.
- Private library stored **outside the web root**; never directory-listed or
  served directly. Media plays only through **short-lived signed URLs** (HMAC,
  constant-time verification, range support).
- Role-based access; admins are unmetered and can require **TOTP MFA**.
- Rate limiting (per-user and per-IP) on AI, registration, and password reset.
- Security headers + CSP via middleware; parameterized queries via Prisma.
- Audit log for admin actions; security-event log; external-search log.

## Credit model (configurable)

`follow_up` 1 · `standard` 2 · `deep_research` 4 · `drafting` 4 · `media_search` 1.
Free first-time credits are granted once after email verification (admin
configurable). Admins are never charged.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | Lint / TS check |
| `npm run db:seed` | Seed admin, demo user, packs, sample library |
| `npm run db:ingest` | Ingest + trust all pending library items |
| `npm run db:setup` | migrate + seed + ingest in one step |

## Going live

Set real `OPENAI_API_KEY`, `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`
(`NEXT_PUBLIC_STRIPE_ENABLED=true`), `EXTERNAL_SEARCH_API_KEY`, `SMTP_URL`, and
strong `NEXTAUTH_SECRET` / `SIGNED_URL_SECRET`. Point `PRIVATE_STORAGE_DIR` at a
private volume outside the web root.
