import { routineNotes, toHevyKg, weekNote } from "./engine";
import type { Lift, MesocyclePlan, WeekResult, WeightUnit } from "./engine";
import type { AccessoryPick } from "./routines/grouping";

export interface RoutineSetDraft {
  type: "warmup" | "normal" | "failure" | "dropset";
  weight_kg: number | null;
  reps: number | null;
  duration_seconds?: number | null;
}

export interface RoutineExerciseDraft {
  exercise_template_id: string;
  title?: string;
  rest_seconds: number | null;
  notes: string | null;
  pinned_notes?: Array<{ content: string }>;
  superset_id?: number | null;
  sets: RoutineSetDraft[];
}

export interface RoutineDraft {
  id?: string;
  title: string;
  notes: string;
  folder_id?: number | null;
  exercises: RoutineExerciseDraft[];
}

export function accessoryExercise(accessory: AccessoryPick): RoutineExerciseDraft {
  const sets: RoutineSetDraft[] = [];
  const count = Math.max(1, accessory.sets || 3);
  for (let i = 0; i < count; i += 1) {
    sets.push({
      type: "normal",
      weight_kg: null,
      reps: accessory.reps || 8,
    });
  }
  return {
    exercise_template_id: accessory.exerciseTemplateId,
    title: accessory.title,
    rest_seconds: 90,
    notes: null,
    sets,
  };
}

export function buildRollingRoutine(options: {
  plan: MesocyclePlan;
  week: WeekResult;
  unit: WeightUnit;
  base?: RoutineDraft | null;
  cycleName?: string;
  title?: string;
  liftIds?: string[];
  accessories?: AccessoryPick[];
}): RoutineDraft {
  const { plan, week, unit } = options;
  const cycleName = options.cycleName ?? "AutoLoad";
  const groupLifts = options.liftIds
    ? plan.lifts.filter((lift) => options.liftIds!.includes(lift.id))
    : plan.lifts;
  const liftByTemplate = new Map(
    groupLifts
      .filter((lift) => lift.exerciseTemplateId)
      .map((lift) => [lift.exerciseTemplateId as string, lift]),
  );
  const allMainTemplateIds = new Set(
    plan.lifts
      .map((lift) => lift.exerciseTemplateId)
      .filter((id): id is string => Boolean(id)),
  );

  const used = new Set<string>();
  const exercises: RoutineExerciseDraft[] = [];

  if (options.base) {
    for (const exercise of options.base.exercises) {
      const lift = liftByTemplate.get(exercise.exercise_template_id);
      if (lift) {
        used.add(lift.id);
        exercises.push(periodizedExercise(exercise, lift, week, unit));
        continue;
      }
      if (allMainTemplateIds.has(exercise.exercise_template_id)) {
        continue;
      }
      exercises.push(exercise);
    }
  }

  for (const lift of groupLifts) {
    if (used.has(lift.id)) continue;
    exercises.push(
      periodizedExercise(
        {
          exercise_template_id: lift.exerciseTemplateId ?? lift.id,
          title: lift.name,
          rest_seconds: 180,
          notes: null,
          sets: [],
        },
        lift,
        week,
        unit,
      ),
    );
  }

  const present = new Set(exercises.map((exercise) => exercise.exercise_template_id));
  for (const accessory of options.accessories ?? []) {
    if (present.has(accessory.exerciseTemplateId)) continue;
    exercises.push(accessoryExercise(accessory));
    present.add(accessory.exerciseTemplateId);
  }

  return {
    id: options.base?.id,
    title: options.title ?? cycleName,
    notes: routineNotes(week),
    folder_id: options.base?.folder_id ?? null,
    exercises,
  };
}

function periodizedExercise(
  base: RoutineExerciseDraft,
  lift: Lift,
  week: WeekResult,
  unit: WeightUnit,
): RoutineExerciseDraft {
  const note = weekNote(week, lift, unit);
  const weight = week.weights[lift.id];
  const workingSets = Math.max(1, week.sets ?? 1);
  const sets: RoutineSetDraft[] = [];
  const warmup = base.sets.find((set) => set.type === "warmup");
  if (warmup) sets.push(warmup);
  for (let i = 0; i < workingSets; i += 1) {
    sets.push({
      type: "normal",
      weight_kg: weight == null ? null : toHevyKg(weight, unit),
      reps: week.reps,
    });
  }
  return {
    ...base,
    title: base.title ?? lift.name,
    notes: note,
    pinned_notes: [{ content: note }],
    sets,
  };
}

export function displayWeightFromKg(
  weightKg: number | null,
  unit: WeightUnit,
): number | null {
  if (weightKg == null) return null;
  if (unit === "kg") return Number(weightKg.toFixed(1));
  return Math.round(weightKg * 2.2046226218);
}
