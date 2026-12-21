import type { PrilepinAssessment, PrilepinStatus, PrilepinZone } from "./types";

/**
 * Prilepin's Chart volume zones.
 * 90%+ uses classic totals of 4–10 with an optimal of 4.
 * Values below 70% use the 55–65 volume targets.
 */
export const PRILEPIN_ZONES: PrilepinZone[] = [
  {
    id: "55-65",
    label: "under 70%",
    minPct: 0,
    maxPct: 0.7,
    repsPerSetMin: 3,
    repsPerSetMax: 6,
    optimal: 24,
    totalMin: 18,
    totalMax: 30,
  },
  {
    id: "70-80",
    label: "70–80%",
    minPct: 0.7,
    maxPct: 0.8,
    repsPerSetMin: 3,
    repsPerSetMax: 6,
    optimal: 18,
    totalMin: 12,
    totalMax: 24,
  },
  {
    id: "80-90",
    label: "80–90%",
    minPct: 0.8,
    maxPct: 0.9,
    repsPerSetMin: 2,
    repsPerSetMax: 4,
    optimal: 15,
    totalMin: 10,
    totalMax: 20,
  },
  {
    id: "90+",
    label: "90%+",
    minPct: 0.9,
    maxPct: 2,
    repsPerSetMin: 1,
    repsPerSetMax: 2,
    optimal: 4,
    totalMin: 4,
    totalMax: 10,
  },
];

export function prilepinZoneFor(pct1RM: number): PrilepinZone {
  if (pct1RM >= 0.9) return PRILEPIN_ZONES[3];
  if (pct1RM >= 0.8) return PRILEPIN_ZONES[2];
  if (pct1RM >= 0.7) return PRILEPIN_ZONES[1];
  return PRILEPIN_ZONES[0];
}

export function recommendSetsReps(
  pct1RM: number,
  options?: { deload?: boolean; test?: boolean },
): { sets: number; reps: number } {
  if (options?.test) {
    return { sets: 1, reps: 1 };
  }

  const zone = prilepinZoneFor(pct1RM);
  let reps = zone.repsPerSetMax;
  if (pct1RM >= 0.95) reps = 1;
  else if (pct1RM >= 0.9) reps = 2;
  else if (pct1RM >= 0.86) reps = 3;
  else if (pct1RM >= 0.8) reps = 4;
  else if (pct1RM >= 0.75) reps = 5;
  else reps = 6;

  reps = Math.min(zone.repsPerSetMax, Math.max(zone.repsPerSetMin, reps));

  const targetTotal = options?.deload
    ? Math.max(zone.totalMin, Math.round(zone.optimal * 0.75))
    : zone.optimal;
  let sets = Math.max(1, Math.round(targetTotal / reps));
  let total = sets * reps;
  while (total > zone.totalMax && sets > 1) {
    sets -= 1;
    total = sets * reps;
  }
  while (total < zone.totalMin) {
    sets += 1;
    total = sets * reps;
  }
  return { sets, reps };
}

function statusFor(totalReps: number, zone: PrilepinZone): PrilepinStatus {
  if (totalReps < zone.totalMin) return "under";
  if (totalReps > zone.totalMax) return "over";
  if (totalReps === zone.optimal) return "optimal";
  return "in-zone";
}

export function assessPrilepin(
  pct1RM: number,
  sets: number | null,
  reps: number,
  options?: { deload?: boolean; test?: boolean },
): PrilepinAssessment {
  const zone = prilepinZoneFor(pct1RM);
  const recommended = recommendSetsReps(pct1RM, options);
  const totalReps = sets == null ? null : sets * reps;
  const repsPerSetOk =
    reps >= zone.repsPerSetMin && reps <= zone.repsPerSetMax;
  const status =
    totalReps == null ? "under" : statusFor(totalReps, zone);

  const statusLabel =
    status === "optimal"
      ? "Optimal volume"
      : status === "in-zone"
        ? "In Prilepin zone"
        : status === "under"
          ? "Under volume"
          : "Over volume";

  const summary = `${statusLabel} · ${zone.label} · ${totalReps ?? "—"} reps (range ${zone.totalMin}–${zone.totalMax}, optimal ${zone.optimal})`;

  return {
    zone,
    totalReps,
    status,
    repsPerSetOk,
    recommendedSets: recommended.sets,
    recommendedReps: recommended.reps,
    summary,
  };
}
