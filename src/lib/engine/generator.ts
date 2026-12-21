import { percentOf1RM } from "./repMax";
import { recommendSetsReps } from "./prilepin";
import { PEAK_13_WEEKS } from "./preset13";
import { materializePlan } from "./plan";
import type {
  CycleConfig,
  DeloadPlacement,
  Lift,
  MesocyclePlan,
  WeekPlan,
} from "./types";
import { DEFAULT_ROUNDING_LB } from "./types";

export const DEFAULT_CUSTOM_CONFIG: CycleConfig = {
  preset: "custom",
  weeks: 6,
  startRI: 0.8,
  endRI: 0.92,
  deload: "every4",
  includeTestWeek: false,
  rounding: DEFAULT_ROUNDING_LB,
};

export const PEAK_13_CONFIG: CycleConfig = {
  preset: "peak13",
  weeks: 13,
  startRI: 0.82,
  endRI: 0.97,
  deload: "every4",
  includeTestWeek: true,
  rounding: DEFAULT_ROUNDING_LB,
};

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

function isDeloadWeek(
  index: number,
  total: number,
  placement: DeloadPlacement,
  includeTestWeek: boolean,
): boolean {
  const week = index + 1;
  const lastWorking = includeTestWeek ? total - 1 : total;
  if (placement === "none") return false;
  if (placement === "end") return week === lastWorking && lastWorking > 1;
  if (placement === "every4") {
    if (week === lastWorking && lastWorking % 4 !== 0 && lastWorking >= 4) {
      return false;
    }
    return week % 4 === 0 && week <= lastWorking;
  }
  return false;
}

export function generateCustomWeeks(config: CycleConfig): WeekPlan[] {
  const total = Math.max(1, Math.round(config.weeks));
  const testIndex = config.includeTestWeek ? total - 1 : -1;
  const workingSlots: number[] = [];

  for (let i = 0; i < total; i += 1) {
    if (i === testIndex) continue;
    if (isDeloadWeek(i, total, config.deload, config.includeTestWeek)) continue;
    workingSlots.push(i);
  }

  const weeks: WeekPlan[] = [];
  for (let i = 0; i < total; i += 1) {
    const week = i + 1;
    if (i === testIndex) {
      weeks.push({
        week,
        sets: 1,
        reps: 1,
        relativeIntensity: 1,
        deload: false,
        test: true,
      });
      continue;
    }

    const deload = isDeloadWeek(i, total, config.deload, config.includeTestWeek);
    if (deload) {
      const deloadRI = 0.7;
      const pct = percentOf1RM(6, deloadRI);
      const rec = recommendSetsReps(pct, { deload: true });
      weeks.push({
        week,
        sets: rec.sets,
        reps: rec.reps,
        relativeIntensity: deloadRI,
        deload: true,
        test: false,
      });
      continue;
    }

    const slot = workingSlots.indexOf(i);
    const t =
      workingSlots.length <= 1 ? 1 : slot / (workingSlots.length - 1);
    const relativeIntensity = Number(
      lerp(config.startRI, config.endRI, t).toFixed(4),
    );
    const previewReps = relativeIntensity >= 0.9 ? 3 : relativeIntensity >= 0.86 ? 4 : relativeIntensity >= 0.83 ? 5 : 6;
    const pct = percentOf1RM(previewReps, relativeIntensity);
    const rec = recommendSetsReps(pct);
    weeks.push({
      week,
      sets: rec.sets,
      reps: rec.reps,
      relativeIntensity,
      deload: false,
      test: false,
    });
  }

  return weeks;
}

export function generatePlan(config: CycleConfig, lifts: Lift[]): MesocyclePlan {
  const weeks =
    config.preset === "peak13" ? PEAK_13_WEEKS : generateCustomWeeks(config);
  return materializePlan(weeks, lifts, config.rounding, config);
}

export function peak13Plan(lifts: Lift[], rounding = DEFAULT_ROUNDING_LB): MesocyclePlan {
  return generatePlan({ ...PEAK_13_CONFIG, rounding }, lifts);
}
