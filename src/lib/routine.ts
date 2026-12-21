import { routineNotes, routineTitle, toHevyKg, weekNote } from "./engine";
import type { Lift, MesocyclePlan, WeekResult, WeightUnit } from "./engine";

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

export function buildRollingRoutine(options: {
  plan: MesocyclePlan;
  week: WeekResult;
  unit: WeightUnit;
  base?: RoutineDraft | null;
  cycleName?: string;
}): RoutineDraft {
  const { plan, week, unit } = options;
  const cycleName = options.cycleName ?? "AutoLoad";
  const liftByTemplate = new Map(
    plan.lifts
      .filter((lift) => lift.exerciseTemplateId)
      .map((lift) => [lift.exerciseTemplateId as string, lift]),
  );

  const used = new Set<string>();
  const exercises: RoutineExerciseDraft[] = [];

  if (options.base) {
    for (const exercise of options.base.exercises) {
      const lift = liftByTemplate.get(exercise.exercise_template_id);
      if (!lift) {
        exercises.push(exercise);
        continue;
      }
      used.add(lift.id);
      exercises.push(periodizedExercise(exercise, lift, week, unit));
    }
  }

  for (const lift of plan.lifts) {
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

  return {
    id: options.base?.id,
    title: routineTitle(week, cycleName),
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
