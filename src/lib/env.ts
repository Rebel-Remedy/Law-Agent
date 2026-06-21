// Centralized, typed environment access. Server-only secrets must never be
// imported into client components.

function str(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

function int(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  databaseUrl: str("DATABASE_URL"),
  appUrl: str("APP_URL", "http://localhost:3000"),
  nextAuthSecret: str("NEXTAUTH_SECRET"),

  privateStorageDir: str(
    "PRIVATE_STORAGE_DIR",
    `${process.cwd()}/.private-library`,
  ),
  signedUrlSecret: str("SIGNED_URL_SECRET", "insecure-dev-secret"),
  signedUrlTtlSeconds: int("SIGNED_URL_TTL_SECONDS", 300),

  openaiApiKey: str("OPENAI_API_KEY"),
  openaiChatModel: str("OPENAI_CHAT_MODEL", "gpt-4o-mini"),
  openaiDeepModel: str("OPENAI_DEEP_MODEL", "gpt-4o"),
  openaiEmbeddingModel: str("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small"),
  openaiTranscribeModel: str("OPENAI_TRANSCRIBE_MODEL", "whisper-1"),

  stripeSecretKey: str("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: str("STRIPE_WEBHOOK_SECRET"),

  externalSearchApiKey: str("EXTERNAL_SEARCH_API_KEY"),

  freeCreditAmount: int("FREE_CREDIT_AMOUNT", 5),

  emailFrom: str("EMAIL_FROM", "no-reply@example.com"),
  smtpUrl: str("SMTP_URL"),
} as const;

// Feature flags derived from presence of credentials. The app is fully
// runnable in "mock" mode without any third-party keys.
export const features = {
  openaiLive: env.openaiApiKey.length > 0,
  stripeLive: env.stripeSecretKey.length > 0,
  externalSearchLive: env.externalSearchApiKey.length > 0,
  emailLive: env.smtpUrl.length > 0,
} as const;

export const EMBEDDING_DIM = 1536;
