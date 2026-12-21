import {
  countRecentRoutineUpdates,
  recordRoutineUpdate,
  saveCycle,
  type StoredCycle,
  type StoredUser,
} from "../db";
import { bestTraining1RM, fromKg, kgToLb } from "../engine";
import { matchCuratedCatalog } from "../lifts/catalog";
import { buildRollingRoutine, type RoutineDraft } from "../routine";
import {
  defaultCombinedLayout,
  groupAccessories,
  layoutRoutineIds,
  normalizeLayout,
} from "../routines/grouping";
import {
  createRoutine,
  getExerciseHistory,
  getRoutine,
  getWorkout,
  listRoutines,
  listTemplates,
  updateRoutine,
  type HevyRoutine,
} from "./client";

const PUT_LIMIT = 20;

export function hevyRoutineToDraft(routine: HevyRoutine): RoutineDraft {
  return {
    id: routine.id,
    title: routine.title,
    notes: routine.notes ?? "",
    folder_id: routine.folder_id,
    exercises: routine.exercises.map((exercise) => ({
      exercise_template_id: exercise.exercise_template_id,
      title: exercise.title,
      rest_seconds: exercise.rest_seconds,
      notes: exercise.notes,
      superset_id: exercise.superset_id,
      sets: exercise.sets.map((set) => ({
        type: (set.type as "normal") ?? "normal",
        weight_kg: set.weight_kg,
        reps: set.reps,
        duration_seconds: set.duration_seconds,
      })),
    })),
  };
}

function toHevyPayload(draft: RoutineDraft) {
  return {
    title: draft.title,
    notes: draft.notes,
    folder_id: draft.folder_id ?? null,
    exercises: draft.exercises.map((exercise) => ({
      exercise_template_id: exercise.exercise_template_id,
      rest_seconds: exercise.rest_seconds,
      notes: exercise.notes,
      pinned_notes: exercise.pinned_notes,
      superset_id: exercise.superset_id ?? null,
      sets: exercise.sets.map((set) => ({
        type: set.type,
        weight_kg: set.weight_kg,
        reps: set.reps,
        duration_seconds: set.duration_seconds ?? null,
      })),
    })),
  };
}

export function cycleRoutineIds(cycle: StoredCycle): string[] {
  const ids = new Set<string>();
  if (cycle.routineId) ids.add(cycle.routineId);
  for (const id of layoutRoutineIds(cycle.plan.routineLayout)) ids.add(id);
  return [...ids];
}

export async function syncRollingRoutine(
  user: StoredUser,
  cycle: StoredCycle,
): Promise<StoredCycle> {
  if (countRecentRoutineUpdates(user.id) >= PUT_LIMIT) {
    throw new Error(
      "Hevy routine update limit reached (20 per 5 minutes). Try Advance again shortly.",
    );
  }

  const week = cycle.plan.weeks.find((item) => item.week === cycle.currentWeek);
  if (!week) throw new Error("Current week is missing from the plan");

  const templates = await listTemplates(user).catch(() => []);
  const layout = normalizeLayout(
    cycle.plan.routineLayout ?? defaultCombinedLayout(cycle.plan.lifts),
    cycle.plan.lifts.map((lift) => lift.id),
    cycle.plan.lifts,
  );

  const nextGroups = [];
  for (const group of layout.groups) {
    let base: RoutineDraft | null = null;
    const existingId = group.routineId ?? (layout.groups.length === 1 ? cycle.routineId : null);
    if (existingId) {
      try {
        base = hevyRoutineToDraft(await getRoutine(user, existingId));
      } catch {
        base = layout.groups.length === 1 ? cycle.baseRoutine : null;
      }
    } else if (layout.groups.length === 1) {
      base = cycle.baseRoutine;
    }

    const mainTemplateIds = cycle.plan.lifts
      .filter((lift) => group.liftIds.includes(lift.id))
      .map((lift) => lift.exerciseTemplateId)
      .filter((id): id is string => Boolean(id));
    const accessories = groupAccessories(group, templates, mainTemplateIds);
    const draft = buildRollingRoutine({
      plan: cycle.plan,
      week,
      unit: cycle.plan.config.rounding.unit,
      base,
      cycleName: group.name || "AutoLoad",
      title: group.name || "AutoLoad",
      liftIds: group.liftIds,
      accessories,
    });

    let routineId = existingId;
    if (routineId) {
      await updateRoutine(user, routineId, toHevyPayload(draft));
      recordRoutineUpdate(user.id);
    } else {
      const created = await createRoutine(user, toHevyPayload(draft));
      routineId = created.id;
      recordRoutineUpdate(user.id);
    }
    nextGroups.push({ ...group, routineId });
  }

  const nextLayout = { ...layout, groups: nextGroups };
  const next = {
    ...cycle,
    routineId: nextGroups[0]?.routineId ?? cycle.routineId,
    status: cycle.status === "draft" ? "active" : cycle.status,
    plan: { ...cycle.plan, routineLayout: nextLayout },
    baseRoutine: cycle.baseRoutine,
  };
  saveCycle(next);
  return next;
}

export async function catalogForUser(user: StoredUser) {
  const [routines, templates] = await Promise.all([
    listRoutines(user),
    listTemplates(user),
  ]);
  const unit = user.weightUnit;
  const matched = matchCuratedCatalog(templates);

  const lifts = [];
  for (const item of matched) {
    let history: Awaited<ReturnType<typeof getExerciseHistory>> = [];
    if (item.exerciseTemplateId) {
      try {
        history = await getExerciseHistory(user, item.exerciseTemplateId);
      } catch {
        history = [];
      }
    }
    const sets = history.map((entry) => ({
      weight:
        entry.weight_kg == null
          ? 0
          : unit === "kg"
            ? entry.weight_kg
            : kgToLb(entry.weight_kg),
      reps: entry.reps ?? 0,
      warmup: entry.set_type === "warmup",
      date: entry.workout_start_time,
    }));
    const best = bestTraining1RM(sets);
    lifts.push({
      id: item.id,
      name: item.name,
      group: item.group,
      exerciseTemplateId: item.exerciseTemplateId ?? undefined,
      matchedTitle: item.matchedTitle,
      unmatched: item.unmatched,
      training1RM: best ? Number(best.training1RM.toFixed(1)) : 0,
      source: best ? "history" : "manual",
      historyNote: item.unmatched
        ? "No matching Hevy exercise found in your catalog"
        : best
          ? `Matched ${item.matchedTitle} · Best recent set ${best.weight.toFixed(1)} ${unit} × ${best.reps}`
          : `Matched ${item.matchedTitle} · No recent 1–10 rep sets`,
    });
  }

  return {
    routines: routines.map((routine) => ({
      id: routine.id,
      title: routine.title,
      exerciseCount: routine.exercises.length,
    })),
    templates: templates.map((template) => ({
      id: template.id,
      title: template.title,
      equipment: template.equipment,
    })),
    lifts,
  };
}

export function suggestNext1RMs(
  cycle: StoredCycle,
  workoutSets: Array<{ liftId: string; weight: number; reps: number; warmup?: boolean }>,
): Record<string, number> {
  const suggested: Record<string, number> = {};
  for (const lift of cycle.plan.lifts) {
    const sets = workoutSets.filter((set) => set.liftId === lift.id);
    const best = bestTraining1RM(sets);
    suggested[lift.id] = best
      ? Number(best.training1RM.toFixed(1))
      : lift.training1RM;
  }
  return suggested;
}

export async function collectWorkoutSets(
  user: StoredUser,
  cycle: StoredCycle,
  workoutId: string,
) {
  const workout = await getWorkout(user, workoutId);
  const unit = cycle.plan.config.rounding.unit;
  const sets: Array<{ liftId: string; weight: number; reps: number; warmup?: boolean }> = [];
  for (const exercise of workout.exercises) {
    const lift = cycle.plan.lifts.find(
      (item) => item.exerciseTemplateId === exercise.exercise_template_id,
    );
    if (!lift) continue;
    for (const set of exercise.sets) {
      if (set.weight_kg == null || set.reps == null) continue;
      sets.push({
        liftId: lift.id,
        weight: fromKg(set.weight_kg, unit),
        reps: set.reps,
        warmup: set.type === "warmup",
      });
    }
  }
  return { workout, sets };
}
