import { CURATED_LIFTS, matchCuratedLift } from "../lifts/catalog";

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

export const LIFT_SUGGESTED_ACCESSORIES: Record<string, SuggestedAccessory[]> = {
  "back-squat": [
    {
      title: "Romanian Deadlift",
      aliases: [
        "romanian deadlift barbell",
        "romanian deadlift dumbbell",
        "romanian deadlift",
        "rdl",
      ],
      sets: 3,
      reps: 8,
    },
    {
      title: "Bulgarian Split Squat",
      aliases: ["bulgarian split squat", "bulgarian squat"],
      sets: 3,
      reps: 8,
    },
    {
      title: "Leg Press",
      aliases: ["leg press machine", "leg press"],
      sets: 3,
      reps: 10,
    },
  ],
  bench: [
    {
      title: "Incline Dumbbell Press",
      aliases: [
        "incline bench press dumbbell",
        "incline dumbbell press",
        "incline bench press",
      ],
      sets: 3,
      reps: 8,
    },
    {
      title: "Triceps Pushdown",
      aliases: ["triceps pushdown", "tricep pushdown", "cable pushdown", "pushdown"],
      sets: 3,
      reps: 10,
    },
    {
      title: "Chest Dip",
      aliases: ["chest dip", "triceps dip", "dips"],
      sets: 3,
      reps: 8,
    },
  ],
  deadlift: [
    {
      title: "Romanian Deadlift",
      aliases: ["romanian deadlift barbell", "romanian deadlift", "rdl"],
      sets: 3,
      reps: 8,
    },
    {
      title: "Barbell Hip Thrust",
      aliases: ["hip thrust barbell", "barbell hip thrust", "hip thrust"],
      sets: 3,
      reps: 8,
    },
    {
      title: "Back Extension",
      aliases: [
        "back extension hyperextension",
        "back extension",
        "hyperextension",
      ],
      sets: 3,
      reps: 10,
    },
  ],
  "overhead-press": [
    {
      title: "Lateral Raise",
      aliases: ["lateral raise dumbbell", "lateral raise", "side raise"],
      sets: 3,
      reps: 12,
    },
    { title: "Face Pull", aliases: ["face pull"], sets: 3, reps: 12 },
    {
      title: "Incline Dumbbell Press",
      aliases: [
        "incline bench press dumbbell",
        "incline dumbbell press",
        "incline bench press",
      ],
      sets: 3,
      reps: 8,
    },
  ],
  "barbell-row": [
    {
      title: "Lat Pulldown",
      aliases: ["lat pulldown cable", "lat pulldown", "pulldown"],
      sets: 3,
      reps: 10,
    },
    { title: "Face Pull", aliases: ["face pull"], sets: 3, reps: 12 },
    {
      title: "Bicep Curl",
      aliases: [
        "bicep curl dumbbell",
        "bicep curl barbell",
        "biceps curl dumbbell",
        "biceps curl barbell",
        "bicep curl",
        "biceps curl",
      ],
      sets: 3,
      reps: 10,
    },
  ],
  "front-squat": [
    {
      title: "Bulgarian Split Squat",
      aliases: ["bulgarian split squat", "bulgarian squat"],
      sets: 3,
      reps: 8,
    },
    {
      title: "Leg Extension",
      aliases: ["leg extension machine", "leg extension"],
      sets: 3,
      reps: 10,
    },
    {
      title: "Hanging Leg Raise",
      aliases: ["hanging leg raise", "hanging knee raise"],
      sets: 3,
      reps: 10,
    },
  ],
  "weighted-pull-up": [
    {
      title: "Seated Cable Row",
      aliases: [
        "seated cable row v grip cable",
        "seated cable row",
        "seated row cable",
        "seated row",
      ],
      sets: 3,
      reps: 10,
    },
    { title: "Face Pull", aliases: ["face pull"], sets: 3, reps: 12 },
    {
      title: "Hammer Curl",
      aliases: ["hammer curl dumbbell", "hammer curl"],
      sets: 3,
      reps: 10,
    },
  ],
  snatch: [
    {
      title: "Overhead Squat",
      aliases: ["overhead squat barbell", "overhead squat"],
      sets: 3,
      reps: 5,
    },
    {
      title: "Romanian Deadlift",
      aliases: ["romanian deadlift barbell", "romanian deadlift", "rdl"],
      sets: 3,
      reps: 8,
    },
    {
      title: "Back Extension",
      aliases: [
        "back extension hyperextension",
        "back extension",
        "hyperextension",
      ],
      sets: 3,
      reps: 10,
    },
  ],
  "clean-jerk": [
    {
      title: "Front Squat",
      aliases: ["front squat barbell", "front squat"],
      sets: 3,
      reps: 5,
    },
    {
      title: "Push Press",
      aliases: ["push press barbell", "push press"],
      sets: 3,
      reps: 5,
    },
    {
      title: "Romanian Deadlift",
      aliases: ["romanian deadlift barbell", "romanian deadlift", "rdl"],
      sets: 3,
      reps: 8,
    },
  ],
};

export function suggestedAccessoriesForLift(liftId: string): SuggestedAccessory[] {
  return LIFT_SUGGESTED_ACCESSORIES[liftId] ?? [];
}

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

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function scoreAccessoryMatch(templateTitle: string, suggestion: SuggestedAccessory): number {
  const normalized = normalizeTitle(templateTitle);
  const tokens = new Set(normalized.split(" ").filter(Boolean));
  let best = 0;
  suggestion.aliases.forEach((alias, index) => {
    const aliasNorm = normalizeTitle(alias);
    const preference = Math.max(0, 20 - index);
    if (normalized === aliasNorm) {
      best = Math.max(best, 100 + preference);
      return;
    }
    if (normalized.includes(aliasNorm)) {
      best = Math.max(best, 70 + preference);
      return;
    }
    const aliasTokens = aliasNorm.split(" ").filter(Boolean);
    if (aliasTokens.length > 0 && aliasTokens.every((token) => tokens.has(token))) {
      best = Math.max(best, 50 + preference);
    }
  });
  return best;
}

function matchSuggestion(
  suggestion: SuggestedAccessory,
  templates: Array<{ id: string; title: string }>,
  excludeIds: Set<string>,
): { id: string; title: string } | null {
  let best: { id: string; title: string } | null = null;
  let bestScore = 0;
  for (const template of templates) {
    if (excludeIds.has(template.id)) continue;
    const score = scoreAccessoryMatch(template.title, suggestion);
    if (score > bestScore) {
      best = template;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : null;
}

export function suggestedAccessoriesForLifts(liftIds: string[]): SuggestedAccessory[] {
  const seen = new Set<string>();
  const suggestions: SuggestedAccessory[] = [];
  for (const liftId of liftIds) {
    for (const suggestion of suggestedAccessoriesForLift(liftId)) {
      const key = normalizeTitle(suggestion.title);
      if (seen.has(key)) continue;
      seen.add(key);
      suggestions.push(suggestion);
    }
  }
  return suggestions;
}

export function matchSuggestedAccessories(
  templates: Array<{ id: string; title: string }>,
  excludeIds: Set<string> = new Set(),
  liftIds: string[] = [],
): AccessoryPick[] {
  const picks: AccessoryPick[] = [];
  const blocked = new Set(excludeIds);
  for (const suggestion of suggestedAccessoriesForLifts(liftIds)) {
    const match = matchSuggestion(suggestion, templates, blocked);
    if (!match) continue;
    if (picks.some((item) => item.exerciseTemplateId === match.id)) continue;
    picks.push({
      exerciseTemplateId: match.id,
      title: match.title,
      sets: suggestion.sets,
      reps: suggestion.reps,
    });
    blocked.add(match.id);
  }
  return picks;
}

function primaryLiftTemplateIds(
  group: RoutineGroup,
  templates: Array<{ id: string; title: string }>,
  mainTemplateIds: string[],
): string[] {
  const ids = new Set(mainTemplateIds);
  for (const liftId of group.liftIds) {
    const curated = CURATED_LIFTS.find((lift) => lift.id === liftId);
    if (!curated) continue;
    const matched = matchCuratedLift(curated, templates);
    if (matched) ids.add(matched.id);
  }
  return [...ids];
}

export function groupAccessories(
  group: RoutineGroup,
  templates: Array<{ id: string; title: string }>,
  mainTemplateIds: string[],
): AccessoryPick[] {
  const explicit = group.accessories ?? [];
  if (!group.includeSuggestedAccessories) return explicit;
  const exclude = new Set([
    ...primaryLiftTemplateIds(group, templates, mainTemplateIds),
    ...explicit.map((item) => item.exerciseTemplateId),
  ]);
  return [...explicit, ...matchSuggestedAccessories(templates, exclude, group.liftIds)];
}
