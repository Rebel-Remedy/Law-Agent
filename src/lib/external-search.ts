import { prisma } from "./prisma";
import { features } from "./env";
import type { ConfidenceLabel } from "./retrieval";

// Preferred authoritative domains (requirements §10.3).
export const PREFERRED_DOMAINS = [
  "uscourts.gov",
  ".gov",
  "courts.state",
  "legalaid",
  "lawhelp.org",
  "law.cornell.edu",
];

export interface ExternalResult {
  title: string;
  url: string;
  snippet: string;
}

// Determines whether external search is permitted for this turn
// (requirements §10.3). External search is allowed ONLY when the internal
// library is insufficient, the user explicitly asks for current public info,
// or current law/forms/deadlines need verification.
export function shouldUseExternal(params: {
  confidence: ConfidenceLabel;
  userExplicitlyAsked: boolean;
  needsCurrentLaw: boolean;
  adminDisabled: boolean;
}): boolean {
  if (params.adminDisabled) return false;
  if (params.userExplicitlyAsked) return true;
  if (params.needsCurrentLaw) return true;
  return params.confidence === "No reliable internal match";
}

const CURRENT_LAW_RE =
  /\b(current|latest|2024|2025|2026|this year|filing fee|deadline|statute|new law|court rule|form number|how much (is|to)|recent)\b/i;

export function needsCurrentLaw(text: string): boolean {
  return CURRENT_LAW_RE.test(text);
}

export function userAskedForExternal(text: string): boolean {
  return /\b(search (the )?(web|internet|online)|look ?up online|current public|official (site|website|source))\b/i.test(
    text,
  );
}

export async function externalSearch(
  query: string,
  reason: string,
  messageId?: string,
): Promise<ExternalResult[]> {
  let results: ExternalResult[];
  if (!features.externalSearchLive) {
    // MOCK: return a clearly-labeled placeholder pointing at official sources.
    results = [
      {
        title: "Official court self-help resources (verify locally)",
        url: "https://www.uscourts.gov/about-federal-courts/types-cases",
        snippet:
          "[MOCK external result] Configure EXTERNAL_SEARCH_API_KEY for live web search. Always verify current law, forms, fees, and deadlines on official .gov court and statute websites for your jurisdiction.",
      },
    ];
  } else {
    // Live integration point. Implement against your chosen provider here,
    // restricting to PREFERRED_DOMAINS. Returns [] until implemented.
    results = [];
  }

  await prisma.externalSearchLog.create({
    data: {
      messageId: messageId ?? null,
      query,
      domains: PREFERRED_DOMAINS,
      reason,
    },
  });

  return results;
}

export async function externalSearchDisabledByAdmin(): Promise<boolean> {
  const s = await prisma.siteSetting.findUnique({
    where: { key: "external_search_disabled" },
  });
  return s?.value === true;
}
