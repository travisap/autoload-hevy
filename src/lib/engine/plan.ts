import { assessPrilepin } from "./prilepin";
import { percentOf1RM, repMaxPct } from "./repMax";
import { targetWeight } from "./rounding";
import type {
  Lift,
  MesocyclePlan,
  RoundingConfig,
  WeekPlan,
  WeekResult,
} from "./types";

export function materializeWeek(
  week: WeekPlan,
  lifts: Lift[],
  rounding: RoundingConfig,
): WeekResult {
  const repMax = repMaxPct(week.reps);
  const pct1RM = percentOf1RM(week.reps, week.relativeIntensity);
  const weights: Record<string, number | null> = {};
  for (const lift of lifts) {
    weights[lift.id] = week.test
      ? targetWeight(1, lift.training1RM, rounding)
      : targetWeight(pct1RM, lift.training1RM, rounding);
  }
  return {
    ...week,
    repMaxPct: repMax,
    pct1RM,
    totalReps: week.sets == null ? null : week.sets * week.reps,
    prilepin: assessPrilepin(pct1RM, week.sets, week.reps, {
      deload: week.deload,
      test: week.test,
    }),
    weights,
  };
}

export function materializePlan(
  weeks: WeekPlan[],
  lifts: Lift[],
  rounding: RoundingConfig,
  config: MesocyclePlan["config"],
): MesocyclePlan {
  return {
    config,
    lifts,
    weeks: weeks.map((week) => materializeWeek(week, lifts, rounding)),
  };
}

export function updateWeekPlan(
  plan: MesocyclePlan,
  weekNumber: number,
  patch: Partial<Pick<WeekPlan, "sets" | "reps" | "relativeIntensity" | "deload" | "test">>,
): MesocyclePlan {
  const weeks = plan.weeks.map((week) => {
    if (week.week !== weekNumber) {
      return {
        week: week.week,
        sets: week.sets,
        reps: week.reps,
        relativeIntensity: week.relativeIntensity,
        deload: week.deload,
        test: week.test,
      };
    }
    return {
      week: week.week,
      sets: patch.sets === undefined ? week.sets : patch.sets,
      reps: patch.reps ?? week.reps,
      relativeIntensity: patch.relativeIntensity ?? week.relativeIntensity,
      deload: patch.deload ?? week.deload,
      test: patch.test ?? week.test,
    };
  });
  return {
    ...materializePlan(weeks, plan.lifts, plan.config.rounding, plan.config),
    routineLayout: plan.routineLayout,
  };
}

export function applyPrilepinRecommendation(
  plan: MesocyclePlan,
  weekNumber: number,
): MesocyclePlan {
  const week = plan.weeks.find((item) => item.week === weekNumber);
  if (!week || week.test) return plan;
  return updateWeekPlan(plan, weekNumber, {
    sets: week.prilepin.recommendedSets,
    reps: week.prilepin.recommendedReps,
  });
}
