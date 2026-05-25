export const TIERS = ["S", "A", "B", "C", "D", "F"] as const;

export type Tier = (typeof TIERS)[number];

export function normalizeTier(input: string): Tier | null {
  const normalized = input.trim().toUpperCase();
  return TIERS.includes(normalized as Tier) ? (normalized as Tier) : null;
}
