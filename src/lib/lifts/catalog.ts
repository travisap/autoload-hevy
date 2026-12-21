export type LiftGroupId = "big-three" | "secondary" | "olympic";

export interface CatalogTemplate {
  id: string;
  title: string;
  equipment?: string;
  is_custom?: boolean;
}

export interface CuratedLift {
  id: string;
  name: string;
  group: LiftGroupId;
  aliases: string[];
  required: string[][];
  forbidden: string[];
  preferEquipment?: string[];
}

export interface MatchedLift {
  id: string;
  name: string;
  group: LiftGroupId;
  exerciseTemplateId: string | null;
  matchedTitle: string | null;
  unmatched: boolean;
}

export const LIFT_GROUPS: Array<{ id: LiftGroupId; label: string; hint: string }> = [
  {
    id: "big-three",
    label: "The Big Three",
    hint: "Powerlifting competition lifts",
  },
  {
    id: "secondary",
    label: "Secondary Compound Lifts",
    hint: "Heavy barbell and weighted strength work",
  },
  {
    id: "olympic",
    label: "Olympic Lifts",
    hint: "Snatch and clean & jerk variations",
  },
];

export const CURATED_LIFTS: CuratedLift[] = [
  {
    id: "back-squat",
    name: "Back Squat",
    group: "big-three",
    aliases: ["squat barbell", "barbell squat", "back squat", "back squat barbell"],
    required: [["squat"]],
    forbidden: [
      "front",
      "goblet",
      "hack",
      "split",
      "overhead",
      "jump",
      "pistol",
      "smith",
      "sissy",
      "zercher",
      "belt",
      "box",
    ],
    preferEquipment: ["barbell"],
  },
  {
    id: "bench",
    name: "Barbell Bench Press",
    group: "big-three",
    aliases: [
      "bench press barbell",
      "barbell bench press",
      "bench press",
      "barbell bench",
    ],
    required: [["bench"]],
    forbidden: [
      "dumbbell",
      "incline",
      "decline",
      "smith",
      "machine",
      "close",
      "guillotine",
      "floor",
      "board",
    ],
    preferEquipment: ["barbell"],
  },
  {
    id: "deadlift",
    name: "Deadlift",
    group: "big-three",
    aliases: [
      "deadlift barbell",
      "barbell deadlift",
      "deadlift",
      "sumo deadlift",
      "sumo deadlift barbell",
      "conventional deadlift",
    ],
    required: [["deadlift"]],
    forbidden: [
      "romanian",
      "stiff",
      "snatch",
      "trap",
      "dumbbell",
      "kettlebell",
      "smith",
    ],
    preferEquipment: ["barbell"],
  },
  {
    id: "overhead-press",
    name: "Standing Overhead Press",
    group: "secondary",
    aliases: [
      "overhead press barbell",
      "barbell overhead press",
      "overhead press",
      "military press",
      "military press barbell",
      "strict military press",
      "strict military press barbell",
      "standing press barbell",
    ],
    required: [["overhead", "press"], ["military", "press"], ["strict", "press"]],
    forbidden: ["push", "dumbbell", "seated", "arnold", "machine", "smith", "behind"],
    preferEquipment: ["barbell"],
  },
  {
    id: "barbell-row",
    name: "Barbell Row",
    group: "secondary",
    aliases: [
      "bent over row barbell",
      "barbell bent over row",
      "pendlay row",
      "pendlay row barbell",
      "barbell row",
      "bent over row",
    ],
    required: [["row"]],
    forbidden: [
      "dumbbell",
      "cable",
      "seated",
      "machine",
      "tbar",
      "t bar",
      "inverted",
      "smith",
      "upright",
    ],
    preferEquipment: ["barbell"],
  },
  {
    id: "front-squat",
    name: "Front Squat",
    group: "secondary",
    aliases: ["front squat barbell", "front squat", "barbell front squat"],
    required: [["front", "squat"]],
    forbidden: ["smith", "dumbbell", "goblet"],
    preferEquipment: ["barbell"],
  },
  {
    id: "weighted-pull-up",
    name: "Weighted Pull-Ups",
    group: "secondary",
    aliases: [
      "pull up weighted",
      "weighted pull up",
      "pull up",
      "chin up",
      "weighted chin up",
      "chin up weighted",
    ],
    required: [["pull", "up"], ["chin", "up"], ["pullup"], ["chinup"]],
    forbidden: ["assisted", "lat", "pulldown", "band"],
  },
  {
    id: "snatch",
    name: "Snatch",
    group: "olympic",
    aliases: ["snatch", "power snatch", "barbell snatch", "squat snatch"],
    required: [["snatch"]],
    forbidden: ["deadlift", "pull", "high", "grip", "balance"],
    preferEquipment: ["barbell"],
  },
  {
    id: "clean-jerk",
    name: "Clean & Jerk",
    group: "olympic",
    aliases: [
      "clean and jerk",
      "clean jerk",
      "power clean",
      "clean barbell",
      "barbell clean",
      "squat clean",
    ],
    required: [["clean"]],
    forbidden: ["pull", "deadlift"],
    preferEquipment: ["barbell"],
  },
];

export const DEFAULT_SELECTED_LIFT_IDS = ["back-squat", "bench", "deadlift"];

export function normalizeExerciseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function tokensOf(title: string): Set<string> {
  return new Set(normalizeExerciseTitle(title).split(" ").filter(Boolean));
}

function hasRequired(tokens: Set<string>, required: string[][]): boolean {
  return required.some((group) => group.every((token) => tokens.has(token)));
}

function hasForbidden(normalized: string, tokens: Set<string>, forbidden: string[]): boolean {
  return forbidden.some((item) => {
    if (item.includes(" ")) return normalized.includes(item);
    return tokens.has(item);
  });
}

function equipmentScore(template: CatalogTemplate, prefer?: string[]): number {
  if (!prefer?.length) return 0;
  const equipment = (template.equipment ?? "").toLowerCase();
  if (prefer.includes(equipment)) return 12;
  if (!equipment || equipment === "none") return 2;
  return -20;
}

export function scoreTemplateForLift(
  lift: CuratedLift,
  template: CatalogTemplate,
): number {
  const normalized = normalizeExerciseTitle(template.title);
  const tokens = tokensOf(template.title);
  if (!hasRequired(tokens, lift.required)) return 0;
  if (hasForbidden(normalized, tokens, lift.forbidden)) return 0;

  let score = 20;
  if (lift.aliases.includes(normalized)) score += 80;
  else if (lift.aliases.some((alias) => normalized.includes(alias))) score += 40;

  score += equipmentScore(template, lift.preferEquipment);
  if (template.is_custom) score -= 4;

  if (lift.id === "deadlift" && tokens.has("sumo")) score += 6;
  if (lift.id === "deadlift" && !tokens.has("sumo") && tokens.has("deadlift")) score += 10;
  if (lift.id === "weighted-pull-up" && tokens.has("weighted")) score += 18;
  if (lift.id === "clean-jerk" && tokens.has("jerk")) score += 16;
  if (lift.id === "snatch" && tokens.has("power")) score -= 6;
  if (lift.id === "barbell-row" && (tokens.has("pendlay") || tokens.has("bent"))) score += 8;

  return score;
}

export function matchCuratedLift(
  lift: CuratedLift,
  templates: CatalogTemplate[],
): CatalogTemplate | null {
  let best: CatalogTemplate | null = null;
  let bestScore = 0;
  for (const template of templates) {
    const score = scoreTemplateForLift(lift, template);
    if (score > bestScore) {
      best = template;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : null;
}

export function matchCuratedCatalog(templates: CatalogTemplate[]): MatchedLift[] {
  return CURATED_LIFTS.map((lift) => {
    const matched = matchCuratedLift(lift, templates);
    return {
      id: lift.id,
      name: lift.name,
      group: lift.group,
      exerciseTemplateId: matched?.id ?? null,
      matchedTitle: matched?.title ?? null,
      unmatched: !matched,
    };
  });
}

export function filterCuratedLifts<T extends { name: string; group: LiftGroupId; matchedTitle?: string | null }>(
  lifts: T[],
  query: string,
): T[] {
  const needle = normalizeExerciseTitle(query);
  if (!needle) return lifts;
  return lifts.filter((lift) => {
    const group = LIFT_GROUPS.find((item) => item.id === lift.group);
    const haystack = normalizeExerciseTitle(
      `${lift.name} ${lift.matchedTitle ?? ""} ${group?.label ?? ""}`,
    );
    return needle.split(" ").every((part) => haystack.includes(part));
  });
}

export function curatedLiftById(id: string): CuratedLift | undefined {
  return CURATED_LIFTS.find((lift) => lift.id === id);
}
