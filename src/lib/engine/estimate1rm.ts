import { estimate1RM, isChartReps } from "./repMax";
import type { HistorySet } from "./types";

export interface EstimatedMax {
  training1RM: number;
  weight: number;
  reps: number;
  date?: string;
}

/**
 * Prefill Training 1RM from the best recent working set by running the
 * Rep Max chart backwards: est1RM = weight / Rep Max %(reps).
 */
export function bestTraining1RM(sets: HistorySet[]): EstimatedMax | null {
  let best: EstimatedMax | null = null;
  for (const set of sets) {
    if (set.warmup) continue;
    if (!set.weight || !set.reps) continue;
    if (!isChartReps(set.reps)) continue;
    const training1RM = estimate1RM(set.weight, set.reps);
    if (!best || training1RM > best.training1RM) {
      best = {
        training1RM,
        weight: set.weight,
        reps: set.reps,
        date: set.date,
      };
    }
  }
  return best;
}

export function roundSuggested1RM(value: number, increment: number): number {
  return Math.round(value / increment) * increment;
}
