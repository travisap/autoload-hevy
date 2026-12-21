/** Rep-max percentages used to convert planned reps into a share of Training 1RM. */
export const REP_MAX_CHART: Record<number, number> = {
  1: 1.0,
  2: 0.95,
  3: 0.93,
  4: 0.9,
  5: 0.87,
  6: 0.85,
  7: 0.83,
  8: 0.8,
  9: 0.77,
  10: 0.75,
};

export const MIN_CHART_REPS = 1;
export const MAX_CHART_REPS = 10;

export function repMaxPct(reps: number): number {
  const key = Math.round(reps);
  const pct = REP_MAX_CHART[key];
  if (pct === undefined) {
    throw new Error(`Rep Max Chart covers 1–10 reps, got ${reps}`);
  }
  return pct;
}

export function isChartReps(reps: number): boolean {
  const key = Math.round(reps);
  return key >= MIN_CHART_REPS && key <= MAX_CHART_REPS;
}

/** Invert the chart: estimated Training 1RM = weight / Rep Max %(reps). */
export function estimate1RM(weight: number, reps: number): number {
  return weight / repMaxPct(reps);
}

export function percentOf1RM(reps: number, relativeIntensity: number): number {
  return repMaxPct(reps) * relativeIntensity;
}
