// Credit deduction model (requirements §12.4). Costs are per interaction type.
export type InteractionType =
  | "follow_up"
  | "standard"
  | "deep_research"
  | "drafting"
  | "media_search";

export const CREDIT_COSTS: Record<InteractionType, number> = {
  follow_up: 1,
  standard: 2,
  deep_research: 4,
  drafting: 4,
  media_search: 1,
};

export const INTERACTION_LABELS: Record<InteractionType, string> = {
  follow_up: "Basic follow-up question",
  standard: "Standard legal route answer",
  deep_research: "Deep research answer (external verification)",
  drafting: "Document/template drafting help",
  media_search: "Media transcript search",
};

export function costFor(type: InteractionType): number {
  return CREDIT_COSTS[type];
}
