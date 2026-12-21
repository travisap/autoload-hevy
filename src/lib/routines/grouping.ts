import { CURATED_LIFTS } from "../lifts/catalog";

export type GroupingMode = "combined" | "split";

export interface AccessoryPick {
  exerciseTemplateId: string;
  title: string;
  sets: number;
  reps: number;
}

export interface RoutineGroup {
  id: string;
  name: string;
  liftIds: string[];
  accessories: AccessoryPick[];
  includeSuggestedAccessories?: boolean;
  nameCustomized?: boolean;
  routineId?: string | null;
}

export interface RoutineLayout {
  mode: GroupingMode;
  groups: RoutineGroup[];
}

export interface SuggestedAccessory {
  title: string;
  aliases: string[];
  sets: number;
  reps: number;
}

export const SUGGESTED_ACCESSORIES: SuggestedAccessory[] = [
  { title: "Pull Up", aliases: ["pull up", "chin up"], sets: 3, reps: 8 },
  { title: "Bent Over Row (Barbell)", aliases: ["bent over row", "barbell row", "pendlay row"], sets: 3, reps: 8 },
  { title: "Plank", aliases: ["plank"], sets: 3, reps: 1 },
];

export function liftName(id: string, lifts: Array<{ id: string; name: string }> = []): string {
  return (
    lifts.find((lift) => lift.id === id)?.name ??
    CURATED_LIFTS.find((lift) => lift.id === id)?.name ??
    id
  );
}

export function formatTargetLifts(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

export function defaultRoutineName(
  liftIds: string[],
  lifts: Array<{ id: string; name: string }> = [],
): string {
  const names = liftIds.map((id) => liftName(id, lifts)).filter(Boolean);
  const targets = formatTargetLifts(names);
  return targets ? `AutoLoad - ${targets}` : "AutoLoad";
}

function resolveLifts(
  lifts: Array<{ id: string; name: string }> | string[],
): Array<{ id: string; name: string }> {
  return lifts.map((lift) =>
    typeof lift === "string" ? { id: lift, name: liftName(lift) } : lift,
  );
}

export function defaultCombinedLayout(
  lifts: Array<{ id: string; name: string }> | string[],
  name?: string,
): RoutineLayout {
  const resolved = resolveLifts(lifts);
  return {
    mode: "combined",
    groups: [
      {
        id: "combined",
        name: name ?? defaultRoutineName(resolved.map((lift) => lift.id), resolved),
        liftIds: resolved.map((lift) => lift.id),
        accessories: [],
        includeSuggestedAccessories: false,
        nameCustomized: Boolean(name),
        routineId: null,
      },
    ],
  };
}

export function defaultSplitLayout(
  lifts: Array<{ id: string; name: string }>,
): RoutineLayout {
  return {
    mode: "split",
    groups: lifts.map((lift, index) => ({
      id: `day-${index + 1}`,
      name: defaultRoutineName([lift.id], lifts),
      liftIds: [lift.id],
      accessories: [],
      includeSuggestedAccessories: false,
      nameCustomized: false,
      routineId: null,
    })),
  };
}

function refreshedName(
  group: RoutineGroup,
  lifts: Array<{ id: string; name: string }>,
): string {
  const fallback = defaultRoutineName(group.liftIds, lifts);
  if (group.nameCustomized) return group.name || fallback;
  return fallback;
}

export function accessoryKey(item: { exerciseTemplateId: string }): string {
  return item.exerciseTemplateId;
}

export function normalizeLayout(
  layout: RoutineLayout | null | undefined,
  selectedLiftIds: string[],
  lifts: Array<{ id: string; name: string }> = [],
): RoutineLayout {
  const selected = [...selectedLiftIds];
  if (!layout || layout.groups.length === 0) {
    return defaultCombinedLayout(selected.map((id) => ({ id, name: liftName(id, lifts) })));
  }

  if (layout.mode === "combined") {
    const current = layout.groups[0] ?? defaultCombinedLayout(selected).groups[0];
    const next = {
      ...current,
      id: current.id || "combined",
      liftIds: selected,
      accessories: current.accessories ?? [],
      includeSuggestedAccessories: Boolean(current.includeSuggestedAccessories),
    };
    return {
      mode: "combined",
      groups: [{ ...next, name: refreshedName(next, lifts) }],
    };
  }

  const assigned = new Set<string>();
  const groups = layout.groups.map((group, index) => {
    const liftIds = group.liftIds.filter((id) => selected.includes(id) && !assigned.has(id));
    liftIds.forEach((id) => assigned.add(id));
    const next = {
      ...group,
      id: group.id || `day-${index + 1}`,
      liftIds,
      accessories: group.accessories ?? [],
      includeSuggestedAccessories: Boolean(group.includeSuggestedAccessories),
    };
    return { ...next, name: refreshedName(next, lifts) };
  });

  const unassigned = selected.filter((id) => !assigned.has(id));
  if (unassigned.length > 0) {
    if (groups.length === 0) {
      return defaultSplitLayout(unassigned.map((id) => ({ id, name: liftName(id, lifts) })));
    }
    const first = {
      ...groups[0],
      liftIds: [...groups[0].liftIds, ...unassigned],
    };
    groups[0] = { ...first, name: refreshedName(first, lifts) };
  }

  return {
    mode: "split",
    groups: groups.filter((group) => group.liftIds.length > 0 || groups.length === 1),
  };
}

export function layoutLiftIds(layout: RoutineLayout): string[] {
  return layout.groups.flatMap((group) => group.liftIds);
}

export function layoutRoutineIds(layout: RoutineLayout | null | undefined): string[] {
  if (!layout) return [];
  return layout.groups
    .map((group) => group.routineId)
    .filter((id): id is string => Boolean(id));
}

export function matchSuggestedAccessories(
  templates: Array<{ id: string; title: string }>,
  excludeIds: Set<string> = new Set(),
): AccessoryPick[] {
  const picks: AccessoryPick[] = [];
  for (const suggestion of SUGGESTED_ACCESSORIES) {
    const match = templates.find((template) => {
      if (excludeIds.has(template.id)) return false;
      const title = template.title.toLowerCase();
      return suggestion.aliases.some((alias) => title.includes(alias));
    });
    if (!match) continue;
    if (picks.some((item) => item.exerciseTemplateId === match.id)) continue;
    picks.push({
      exerciseTemplateId: match.id,
      title: match.title,
      sets: suggestion.sets,
      reps: suggestion.reps,
    });
  }
  return picks;
}

export function groupAccessories(
  group: RoutineGroup,
  templates: Array<{ id: string; title: string }>,
  mainTemplateIds: string[],
): AccessoryPick[] {
  const explicit = group.accessories ?? [];
  if (!group.includeSuggestedAccessories) return explicit;
  const exclude = new Set([
    ...mainTemplateIds,
    ...explicit.map((item) => item.exerciseTemplateId),
  ]);
  return [...explicit, ...matchSuggestedAccessories(templates, exclude)];
}
