"use client";

import { LIFT_GROUPS, filterCuratedLifts, type LiftGroupId } from "@/lib/lifts/catalog";
import type { WeightUnit } from "@/lib/engine";

export interface PickerLift {
  id: string;
  name: string;
  group: LiftGroupId;
  training1RM: number;
  historyNote?: string;
  matchedTitle?: string | null;
  unmatched?: boolean;
}

export function LiftPicker({
  lifts,
  selected,
  unit,
  query,
  onQuery,
  onToggle,
  onTraining1RM,
}: {
  lifts: PickerLift[];
  selected: string[];
  unit: WeightUnit;
  query: string;
  onQuery: (value: string) => void;
  onToggle: (id: string) => void;
  onTraining1RM: (id: string, value: number) => void;
}) {
  const visible = filterCuratedLifts(lifts, query);

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
          Search 1RM lifts
        </span>
        <input
          className="field"
          type="search"
          value={query}
          placeholder="Search squat, bench, snatch…"
          onChange={(event) => onQuery(event.target.value)}
        />
      </label>
      <p className="text-sm leading-6 text-[var(--muted)]">
        1RM periodization is designed for heavy compound strength lifts. AutoLoad
        only lists those movements and matches each one to your Hevy catalog.
      </p>
      {LIFT_GROUPS.map((group) => {
        const groupLifts = visible.filter((lift) => lift.group === group.id);
        if (groupLifts.length === 0) return null;
        return (
          <section key={group.id} className="space-y-3">
            <div>
              <h2 className="display text-2xl">{group.label}</h2>
              <p className="text-xs text-[var(--muted)]">{group.hint}</p>
            </div>
            {groupLifts.map((lift) => {
              const on = selected.includes(lift.id);
              return (
                <div key={lift.id} className={`card p-4 ${on ? "border-[var(--blue)]" : ""}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <label className="flex min-w-0 items-center gap-3">
                      <input
                        className="h-5 w-5 shrink-0 accent-[var(--blue)]"
                        type="checkbox"
                        checked={on}
                        onChange={() => onToggle(lift.id)}
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold">{lift.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {lift.historyNote ?? "Manual Training 1RM"}
                        </span>
                      </span>
                    </label>
                    <div className="w-full sm:w-32 sm:shrink-0">
                      <input
                        className="field text-right"
                        type="number"
                        inputMode="decimal"
                        value={lift.training1RM || ""}
                        onChange={(event) => onTraining1RM(lift.id, Number(event.target.value))}
                      />
                      <p className="mt-1 text-right text-[10px] uppercase tracking-wider text-[var(--muted)]">
                        {unit} 1RM
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
      {visible.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No curated 1RM lifts match that search.</p>
      ) : null}
    </div>
  );
}
