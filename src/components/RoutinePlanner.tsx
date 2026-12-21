"use client";

import { useState } from "react";
import type { Lift } from "@/lib/engine";
import {
  defaultCombinedLayout,
  defaultSplitLayout,
  matchSuggestedAccessories,
  suggestedAccessoriesForLifts,
  type AccessoryPick,
  type RoutineLayout,
} from "@/lib/routines/grouping";

export interface CatalogTemplateOption {
  id: string;
  title: string;
}

export function RoutinePlanner({
  lifts,
  layout,
  templates,
  onChange,
}: {
  lifts: Lift[];
  layout: RoutineLayout;
  templates: CatalogTemplateOption[];
  onChange: (layout: RoutineLayout) => void;
}) {
  const [openAccessories, setOpenAccessories] = useState<Record<string, boolean>>({});
  const [queries, setQueries] = useState<Record<string, string>>({});
  const [combinedName, setCombinedName] = useState<{ name: string; customized: boolean } | null>(
    layout.mode === "combined"
      ? { name: layout.groups[0]?.name ?? "", customized: Boolean(layout.groups[0]?.nameCustomized) }
      : null,
  );

  function setMode(mode: RoutineLayout["mode"]) {
    if (mode === layout.mode) return;
    if (mode === "split") {
      setCombinedName({
        name: layout.groups[0]?.name ?? "",
        customized: Boolean(layout.groups[0]?.nameCustomized),
      });
      onChange(defaultSplitLayout(lifts.map((lift) => ({ id: lift.id, name: lift.name }))));
      return;
    }
    onChange(
      defaultCombinedLayout(
        lifts.map((lift) => lift.id),
        combinedName?.customized ? combinedName.name : undefined,
      ),
    );
  }

  function updateGroup(groupId: string, patch: Partial<RoutineLayout["groups"][number]>) {
    onChange({
      ...layout,
      groups: layout.groups.map((group) => (group.id === groupId ? { ...group, ...patch } : group)),
    });
  }

  function assignLift(liftId: string, groupId: string) {
    onChange({
      ...layout,
      groups: layout.groups.map((group) => ({
        ...group,
        liftIds:
          group.id === groupId
            ? Array.from(new Set([...group.liftIds.filter((id) => id !== liftId), liftId]))
            : group.liftIds.filter((id) => id !== liftId),
      })),
    });
  }

  function addDay() {
    const index = layout.groups.length + 1;
    onChange({
      ...layout,
      mode: "split",
      groups: [
        ...layout.groups,
        {
          id: `day-${index}-${Date.now()}`,
          name: `AutoLoad - Day ${index}`,
          liftIds: [],
          accessories: [],
          includeSuggestedAccessories: false,
        },
      ],
    });
  }

  function toggleAccessory(groupId: string, template: CatalogTemplateOption) {
    const group = layout.groups.find((item) => item.id === groupId);
    if (!group) return;
    const exists = group.accessories.some((item) => item.exerciseTemplateId === template.id);
    const accessories: AccessoryPick[] = exists
      ? group.accessories.filter((item) => item.exerciseTemplateId !== template.id)
      : [...group.accessories, { exerciseTemplateId: template.id, title: template.title, sets: 3, reps: 8 }];
    updateGroup(groupId, { accessories });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          aria-pressed={layout.mode === "combined"}
          className={`card p-4 text-left ${layout.mode === "combined" ? "border-[var(--blue)] ring-2 ring-[var(--blue)]" : ""}`}
          onClick={() => setMode("combined")}
        >
          <p className="display text-2xl">One combined routine</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Put every selected 1RM lift into a single AutoLoad routine. Accessories stay off unless you add them.
          </p>
        </button>
        <button
          type="button"
          aria-pressed={layout.mode === "split"}
          className={`card p-4 text-left ${layout.mode === "split" ? "border-[var(--blue)] ring-2 ring-[var(--blue)]" : ""}`}
          onClick={() => setMode("split")}
        >
          <p className="display text-2xl">Split by workout day</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Assign each lift to its own Hevy routine, or combine days such as Squat + Deadlift.
          </p>
        </button>
      </div>

      {layout.mode === "split" ? (
        <div className="card space-y-3 p-4">
          <p className="text-sm text-[var(--muted)]">Assign each selected lift to a workout day.</p>
          {lifts.map((lift) => {
            const current = layout.groups.find((group) => group.liftIds.includes(lift.id))?.id ?? "";
            return (
              <label key={lift.id} className="grid gap-1 text-sm sm:grid-cols-[1fr_14rem] sm:items-center">
                <span className="font-semibold">{lift.name}</span>
                <select
                  className="field"
                  value={current}
                  onChange={(event) => assignLift(lift.id, event.target.value)}
                >
                  {layout.groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          <button type="button" className="btn btn-ghost min-h-11 px-4 text-sm" onClick={addDay}>
            Add workout day
          </button>
        </div>
      ) : null}

      {layout.groups.map((group) => {
        const query = queries[group.id] ?? "";
        const accessoryOpen = Boolean(openAccessories[group.id]);
        const groupMainIds = new Set(
          group.liftIds
            .map((id) => lifts.find((lift) => lift.id === id)?.exerciseTemplateId)
            .filter((id): id is string => Boolean(id)),
        );
        const suggested = matchSuggestedAccessories(
          templates,
          new Set(groupMainIds),
          group.liftIds,
        );
        const suggestedFallback = suggestedAccessoriesForLifts(group.liftIds);
        const matches = templates
          .filter((template) => !groupMainIds.has(template.id))
          .filter((template) => template.title.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 12);
        return (
          <section key={group.id} className="card space-y-3 p-4">
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Routine name
              </span>
              <input
                className="field"
                value={group.name}
                onChange={(event) => {
                  updateGroup(group.id, { name: event.target.value, nameCustomized: true });
                  if (layout.mode === "combined") {
                    setCombinedName({ name: event.target.value, customized: true });
                  }
                }}
              />
            </label>
            <p className="text-sm text-[var(--muted)]">
              Main lifts:{" "}
              {group.liftIds
                .map((id) => lifts.find((lift) => lift.id === id)?.name)
                .filter(Boolean)
                .join(", ") || "None yet"}
            </p>
            <button
              type="button"
              className="btn btn-soft min-h-11 px-4 text-sm"
              onClick={() =>
                setOpenAccessories((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
              }
            >
              {accessoryOpen ? "Hide accessories" : "+ Add accessories (optional)"}
            </button>
            {group.includeSuggestedAccessories ? (
              <p className="text-xs text-[var(--muted)]">
                Suggested accessories will be added to this routine.
                {group.accessories.length > 0
                  ? ` Also added: ${group.accessories.map((item) => item.title).join(", ")}.`
                  : ""}
              </p>
            ) : group.accessories.length > 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Added: {group.accessories.map((item) => item.title).join(", ")}
              </p>
            ) : (
              <p className="text-xs text-[var(--muted)]">Default is main 1RM lifts only.</p>
            )}
            {accessoryOpen ? (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(group.includeSuggestedAccessories)}
                    onChange={(event) =>
                      updateGroup(group.id, { includeSuggestedAccessories: event.target.checked })
                    }
                  />
                  Include suggested accessories
                </label>
                <div className="rounded-2xl bg-[var(--bg-soft)] p-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                    Suggested for this routine
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                    {(suggested.length > 0
                      ? suggested.map((item) => item.title)
                      : suggestedFallback.map((item) => item.title)
                    ).map((title) => (
                      <li key={title}>{title}</li>
                    ))}
                  </ol>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    These stay off until you turn on suggested accessories.
                  </p>
                </div>
                <input
                  className="field"
                  type="search"
                  placeholder="Search Hevy accessories"
                  value={query}
                  onChange={(event) =>
                    setQueries((prev) => ({ ...prev, [group.id]: event.target.value }))
                  }
                />
                <div className="grid gap-2">
                  {matches.map((template) => {
                    const on = group.accessories.some(
                      (item) => item.exerciseTemplateId === template.id,
                    );
                    return (
                      <label key={template.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleAccessory(group.id, template)}
                        />
                        {template.title}
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
