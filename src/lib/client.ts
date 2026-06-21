// Shared client-side constants mirrored from the server credit model.
export const INTERACTION_OPTIONS: {
  value: "standard" | "follow_up" | "deep_research" | "drafting" | "media_search";
  label: string;
  cost: number;
}[] = [
  { value: "standard", label: "Standard legal route answer", cost: 2 },
  { value: "follow_up", label: "Basic follow-up question", cost: 1 },
  { value: "deep_research", label: "Deep research (external verification)", cost: 4 },
  { value: "drafting", label: "Document / template drafting help", cost: 4 },
  { value: "media_search", label: "Media transcript search", cost: 1 },
];

export const LEGAL_TOPICS = [
  "Family",
  "Landlord/Tenant",
  "Debt / Small claims",
  "Employment",
  "Consumer",
  "Probate / Estate",
  "Criminal",
  "Traffic",
  "Immigration",
  "Business",
  "Civil litigation",
  "Other",
];
