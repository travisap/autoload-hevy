import {
  getActiveCycle,
  getCycleByRoutine,
  getUserByHevyId,
  saveCycle,
  type StoredCycle,
  type StoredUser,
} from "./db";
import type { MesocyclePlan } from "./engine";
import {
  collectWorkoutSets,
  cycleRoutineIds,
  suggestNext1RMs,
  syncRollingRoutine,
} from "./hevy/sync";
import type { RoutineDraft } from "./routine";
import { defaultCombinedLayout, normalizeLayout } from "./routines/grouping";

export async function startCycle(options: {
  user: StoredUser;
  plan: MesocyclePlan;
  routineId?: string | null;
  baseRoutine?: RoutineDraft | null;
}): Promise<StoredCycle> {
  const layout = normalizeLayout(
    options.plan.routineLayout ?? defaultCombinedLayout(options.plan.lifts),
    options.plan.lifts.map((lift) => lift.id),
    options.plan.lifts,
  );
  if (options.routineId && layout.groups[0] && !layout.groups[0].routineId) {
    layout.groups[0] = { ...layout.groups[0], routineId: options.routineId };
  }

  const cycle: StoredCycle = {
    id: crypto.randomUUID(),
    userId: options.user.id,
    status: "active",
    currentWeek: 1,
    routineId: options.routineId ?? layout.groups[0]?.routineId ?? null,
    plan: { ...options.plan, routineLayout: layout },
    completedWeeks: [],
    lastWorkoutId: null,
    suggested1RMs: null,
    baseRoutine: options.baseRoutine ?? null,
    completedRoutineIds: [],
  };
  saveCycle(cycle);
  return syncRollingRoutine(options.user, cycle);
}

export async function advanceCycle(
  user: StoredUser,
  options?: { workoutId?: string | null },
): Promise<StoredCycle> {
  const cycle = getActiveCycle(user.id);
  if (!cycle || cycle.status !== "active") {
    throw new Error("No active training block");
  }
  if (options?.workoutId && cycle.lastWorkoutId === options.workoutId) {
    return cycle;
  }

  const completed = Array.from(new Set([...cycle.completedWeeks, cycle.currentWeek]));
  const lastWeek = cycle.plan.weeks[cycle.plan.weeks.length - 1]?.week ?? cycle.currentWeek;
  let suggested = cycle.suggested1RMs;

  if (options?.workoutId) {
    const { sets } = await collectWorkoutSets(user, cycle, options.workoutId);
    suggested = mergeSuggested1RMs(cycle, sets);
  }

  if (cycle.currentWeek >= lastWeek) {
    const done: StoredCycle = {
      ...cycle,
      status: "complete",
      completedWeeks: completed,
      lastWorkoutId: options?.workoutId ?? cycle.lastWorkoutId,
      suggested1RMs: suggested,
      completedRoutineIds: [],
    };
    saveCycle(done);
    return done;
  }

  const next: StoredCycle = {
    ...cycle,
    currentWeek: cycle.currentWeek + 1,
    completedWeeks: completed,
    lastWorkoutId: options?.workoutId ?? cycle.lastWorkoutId,
    suggested1RMs: suggested,
    completedRoutineIds: [],
  };
  saveCycle(next);
  return syncRollingRoutine(user, next);
}

function mergeSuggested1RMs(
  cycle: StoredCycle,
  workoutSets: Array<{ liftId: string; weight: number; reps: number; warmup?: boolean }>,
): Record<string, number> {
  const incoming = suggestNext1RMs(cycle, workoutSets);
  const previous = cycle.suggested1RMs ?? {};
  const merged: Record<string, number> = { ...previous };
  for (const lift of cycle.plan.lifts) {
    const sawLift = workoutSets.some((set) => set.liftId === lift.id);
    merged[lift.id] = sawLift
      ? incoming[lift.id]
      : (previous[lift.id] ?? lift.training1RM);
  }
  return merged;
}

export async function handleWorkoutCreated(hevyUserId: string, workoutId: string) {
  const user = getUserByHevyId(hevyUserId);
  if (!user) return { ignored: true, reason: "unknown-user" };
  const cycle = getActiveCycle(user.id);
  if (!cycle || cycle.status !== "active") {
    return { ignored: true, reason: "no-active-cycle" };
  }

  const { workout, sets } = await collectWorkoutSets(user, cycle, workoutId);
  const routineIds = cycleRoutineIds(cycle);
  const matchesRoutine =
    Boolean(workout.routine_id) && routineIds.includes(workout.routine_id as string);
  const matchesLifts = workout.exercises.some((exercise) =>
    cycle.plan.lifts.some(
      (lift) => lift.exerciseTemplateId === exercise.exercise_template_id,
    ),
  );
  if (!matchesRoutine && !matchesLifts) {
    return { ignored: true, reason: "unrelated-workout" };
  }
  if (workout.routine_id && routineIds.length > 0 && !routineIds.includes(workout.routine_id)) {
    const linked = getCycleByRoutine(user.id, workout.routine_id);
    if (!linked) return { ignored: true, reason: "other-routine" };
  }

  const multiRoutine = routineIds.length > 1;
  if (multiRoutine && workout.routine_id && routineIds.includes(workout.routine_id)) {
    const completedRoutineIds = Array.from(
      new Set([...(cycle.completedRoutineIds ?? []), workout.routine_id]),
    );
    const pending: StoredCycle = {
      ...cycle,
      completedRoutineIds,
      suggested1RMs: mergeSuggested1RMs(cycle, sets),
    };
    saveCycle(pending);
    const allDone = routineIds.every((id) => completedRoutineIds.includes(id));
    if (!allDone) {
      return { ignored: false, cycle: pending, waitingForOtherRoutines: true };
    }
    const updated = await advanceCycle(user, { workoutId });
    return { ignored: false, cycle: updated };
  }

  const updated = await advanceCycle(user, { workoutId });
  return { ignored: false, cycle: updated };
}
