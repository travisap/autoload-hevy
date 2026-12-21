import {
  getActiveCycle,
  getCycleByRoutine,
  getUserByHevyId,
  saveCycle,
  type StoredCycle,
  type StoredUser,
} from "./db";
import type { MesocyclePlan } from "./engine";
import { collectWorkoutSets, suggestNext1RMs, syncRollingRoutine } from "./hevy/sync";
import type { RoutineDraft } from "./routine";

export async function startCycle(options: {
  user: StoredUser;
  plan: MesocyclePlan;
  routineId?: string | null;
  baseRoutine?: RoutineDraft | null;
}): Promise<StoredCycle> {
  const cycle: StoredCycle = {
    id: crypto.randomUUID(),
    userId: options.user.id,
    status: "active",
    currentWeek: 1,
    routineId: options.routineId ?? null,
    plan: options.plan,
    completedWeeks: [],
    lastWorkoutId: null,
    suggested1RMs: null,
    baseRoutine: options.baseRoutine ?? null,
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
    suggested = suggestNext1RMs(cycle, sets);
  }

  if (cycle.currentWeek >= lastWeek) {
    const done: StoredCycle = {
      ...cycle,
      status: "complete",
      completedWeeks: completed,
      lastWorkoutId: options?.workoutId ?? cycle.lastWorkoutId,
      suggested1RMs: suggested,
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
  };
  saveCycle(next);
  return syncRollingRoutine(user, next);
}

export async function handleWorkoutCreated(hevyUserId: string, workoutId: string) {
  const user = getUserByHevyId(hevyUserId);
  if (!user) return { ignored: true, reason: "unknown-user" };
  const cycle = getActiveCycle(user.id);
  if (!cycle || cycle.status !== "active") {
    return { ignored: true, reason: "no-active-cycle" };
  }

  const { workout } = await collectWorkoutSets(user, cycle, workoutId);
  const matchesRoutine =
    Boolean(cycle.routineId) && workout.routine_id === cycle.routineId;
  const matchesLifts = workout.exercises.some((exercise) =>
    cycle.plan.lifts.some(
      (lift) => lift.exerciseTemplateId === exercise.exercise_template_id,
    ),
  );
  if (!matchesRoutine && !matchesLifts) {
    return { ignored: true, reason: "unrelated-workout" };
  }
  if (cycle.routineId && workout.routine_id && workout.routine_id !== cycle.routineId) {
    const linked = getCycleByRoutine(user.id, workout.routine_id);
    if (!linked) return { ignored: true, reason: "other-routine" };
  }

  const updated = await advanceCycle(user, { workoutId });
  return { ignored: false, cycle: updated };
}
