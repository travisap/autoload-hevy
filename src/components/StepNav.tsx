"use client";

export type StudioStep = "lifts" | "cycle" | "routines" | "preview" | "active" | "complete";

const SETUP_STEPS: Array<[StudioStep, string]> = [
  ["lifts", "Lifts"],
  ["cycle", "Cycle"],
  ["routines", "Routines"],
  ["preview", "Grid"],
  ["active", "Sync"],
];

export function StepNav({
  step,
  unlocked,
  onSelect,
}: {
  step: StudioStep;
  unlocked: StudioStep[];
  onSelect: (step: StudioStep) => void;
}) {
  return (
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
      {SETUP_STEPS.map(([id, label]) => {
        const current = step === id || (step === "complete" && id === "active");
        const canOpen = unlocked.includes(id) || (id === "active" && unlocked.includes("active"));
        return (
          <button
            key={id}
            type="button"
            disabled={!canOpen}
            onClick={() => canOpen && onSelect(id === "active" && step === "complete" ? "complete" : id)}
            className={`chip min-h-10 px-3 ${
              current
                ? "bg-[var(--blue)] text-[var(--blue-ink)]"
                : canOpen
                  ? "bg-[var(--bg-soft)] text-[var(--text)]"
                  : "bg-[var(--bg-soft)] text-[var(--muted)] opacity-50"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function setupStepIndex(step: StudioStep): number {
  if (step === "complete") return SETUP_STEPS.length - 1;
  return SETUP_STEPS.findIndex(([id]) => id === step);
}

export function previousSetupStep(step: StudioStep): StudioStep | null {
  const order: StudioStep[] = ["lifts", "cycle", "routines", "preview"];
  const index = order.indexOf(step);
  return index > 0 ? order[index - 1] : null;
}

export function nextSetupStep(step: StudioStep): StudioStep | null {
  const order: StudioStep[] = ["lifts", "cycle", "routines", "preview"];
  const index = order.indexOf(step);
  return index >= 0 && index < order.length - 1 ? order[index + 1] : null;
}
