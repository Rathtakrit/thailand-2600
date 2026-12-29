import type { CritKey } from "./content";

export const CRIT_KEYS: CritKey[] = ["impact", "feasible", "equity", "sustain", "evidence", "hope"];

export type Scores = Record<CritKey, number>;

/** What the AI judge returns for one pitch. */
export type Verdict = {
  scores: Scores;
  notes: Record<CritKey, string>;
  objection: string;
  improve: string;
  vision: string;
  model: string;
};

export const clampScore = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : 5;
};

/** The AI judge counts as three votes; each person's review counts as one. */
export const AI_WEIGHT = 3;

export type Final = { by: Scores; total: number; people: number; hasAi: boolean };

export type ReviewSums = Scores & { people: number };

export function finalScoreFromSums(ai: Scores | null | undefined, rev: ReviewSums | null | undefined): Final | null {
  const people = rev?.people ?? 0;
  if (!ai && people === 0) return null;
  const by = {} as Scores;
  let total = 0;
  const weight = (ai ? AI_WEIGHT : 0) + people;
  for (const k of CRIT_KEYS) {
    const sum = (ai ? clampScore(ai[k]) * AI_WEIGHT : 0) + (rev ? rev[k] : 0);
    by[k] = weight ? sum / weight : 0;
    total += by[k];
  }
  return { by, total, people, hasAi: !!ai };
}

export function finalScore(ai: Scores | null | undefined, reviews: Scores[]): Final | null {
  if (!ai && reviews.length === 0) return null;
  const rev = { impact: 0, feasible: 0, equity: 0, sustain: 0, evidence: 0, hope: 0, people: reviews.length };
  for (const r of reviews) {
    for (const k of CRIT_KEYS) rev[k] += clampScore(r[k]);
  }
  return finalScoreFromSums(ai, rev);
}
