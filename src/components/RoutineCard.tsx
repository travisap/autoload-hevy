import { displayWeightFromKg, type RoutineDraft } from "@/lib/routine";
import type { WeightUnit } from "@/lib/engine";

export function RoutineCard({
  routine,
  unit,
  liveLabel,
}: {
  routine: RoutineDraft;
  unit: WeightUnit;
  liveLabel?: string;
}) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-[var(--line)] px-4 py-3">
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
          {liveLabel ?? "Hevy routine preview"}
        </p>
        <h3 className="display mt-1 text-2xl">{routine.title}</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">{routine.notes}</p>
      </div>
      <div className="divide-y divide-[var(--line)]">
        {routine.exercises.map((exercise) => (
          <div key={`${exercise.exercise_template_id}-${exercise.title}`} className="px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{exercise.title}</p>
                {exercise.notes ? (
                  <p className="mt-1 text-xs leading-5 text-[var(--sky)]">{exercise.notes}</p>
                ) : null}
              </div>
              <span className="tabular text-xs text-[var(--muted)]">
                {exercise.sets.filter((set) => set.type === "normal").length} sets
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {exercise.sets.map((set, index) => {
                const weight = displayWeightFromKg(set.weight_kg, unit);
                return (
                  <span
                    key={index}
                    className="tabular rounded-lg bg-[var(--bg-soft)] px-2 py-1 text-xs text-[var(--muted)]"
                  >
                    {set.type === "warmup" ? "WU " : ""}
                    {weight != null
                      ? `${weight} ${unit}${set.reps != null ? ` × ${set.reps}` : ""}`
                      : set.reps != null
                        ? `× ${set.reps}`
                        : "BW"}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
