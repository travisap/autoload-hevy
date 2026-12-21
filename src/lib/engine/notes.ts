import { formatPct, formatWeight } from "./rounding";
import type { Lift, WeekResult, WeightUnit } from "./types";

export function weekNote(
  week: WeekResult,
  lift: Lift,
  unit: WeightUnit,
): string {
  const weight = week.weights[lift.id];
  const scheme =
    week.sets == null ? `${week.reps} rm` : `${week.sets}×${week.reps}`;
  const load =
    week.test || weight == null
      ? "TEST"
      : `@ ${formatWeight(weight, unit)}`;
  const tag = week.test ? "TEST" : week.deload ? "DELOAD" : `Wk ${week.week}`;
  return `${tag} · ${scheme} ${load} · ${formatPct(week.pct1RM)} 1RM · RI ${formatPct(week.relativeIntensity, 0)}`;
}

export function routineTitle(week: WeekResult, cycleName: string): string {
  if (week.test) return `${cycleName} · 1RM Test`;
  if (week.deload) return `${cycleName} · Wk ${week.week} Deload`;
  return `${cycleName} · Wk ${week.week}`;
}

export function routineNotes(week: WeekResult): string {
  const scheme =
    week.sets == null ? `${week.reps} rep` : `${week.sets}×${week.reps}`;
  if (week.test) {
    return `Week ${week.week} · 1RM test · work up to a heavy single. Relative Intensity 100%.`;
  }
  if (week.deload) {
    return `Week ${week.week} deload · ${scheme} · RI ${formatPct(week.relativeIntensity, 0)} · ${formatPct(week.pct1RM)} of 1RM.`;
  }
  return `Week ${week.week} · ${scheme} · RI ${formatPct(week.relativeIntensity, 0)} · ${formatPct(week.pct1RM)} of 1RM.`;
}
