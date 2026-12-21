import { describe, expect, it } from "vitest";
import {
  defaultCombinedLayout,
  defaultRoutineName,
  defaultSplitLayout,
  groupAccessories,
  layoutLiftIds,
  matchSuggestedAccessories,
  normalizeLayout,
  suggestedAccessoriesForLift,
  suggestedAccessoriesForLifts,
} from "./grouping";

const lifts = [
  { id: "back-squat", name: "Back Squat" },
  { id: "bench", name: "Barbell Bench Press" },
  { id: "deadlift", name: "Deadlift" },
];

const TEMPLATES = [
  { id: "squat", title: "Squat (Barbell)" },
  { id: "bench", title: "Bench Press (Barbell)" },
  { id: "deadlift", title: "Deadlift (Barbell)" },
  { id: "front-squat", title: "Front Squat (Barbell)" },
  { id: "ohp", title: "Overhead Press (Barbell)" },
  { id: "row", title: "Bent Over Row (Barbell)" },
  { id: "pullup", title: "Pull Up (Weighted)" },
  { id: "snatch", title: "Snatch" },
  { id: "clean-jerk", title: "Clean and Jerk" },
  { id: "rdl-bb", title: "Romanian Deadlift (Barbell)" },
  { id: "rdl-db", title: "Romanian Deadlift (Dumbbell)" },
  { id: "bulgarian", title: "Bulgarian Split Squat" },
  { id: "leg-press", title: "Leg Press (Machine)" },
  { id: "incline-db", title: "Incline Bench Press (Dumbbell)" },
  { id: "incline-bb", title: "Incline Bench Press (Barbell)" },
  { id: "pushdown", title: "Triceps Pushdown" },
  { id: "chest-dip", title: "Chest Dip" },
  { id: "triceps-dip", title: "Triceps Dip" },
  { id: "hip-thrust", title: "Hip Thrust (Barbell)" },
  { id: "back-ext", title: "Back Extension (Hyperextension)" },
  { id: "lateral", title: "Lateral Raise (Dumbbell)" },
  { id: "face-pull", title: "Face Pull" },
  { id: "pulldown", title: "Lat Pulldown (Cable)" },
  { id: "curl-db", title: "Bicep Curl (Dumbbell)" },
  { id: "curl-bb", title: "Bicep Curl (Barbell)" },
  { id: "leg-ext", title: "Leg Extension (Machine)" },
  { id: "hanging-lr", title: "Hanging Leg Raise" },
  { id: "seated-row", title: "Seated Cable Row - V Grip (Cable)" },
  { id: "hammer", title: "Hammer Curl (Dumbbell)" },
  { id: "ohs", title: "Overhead Squat (Barbell)" },
  { id: "push-press", title: "Push Press" },
  { id: "plank", title: "Plank" },
];

describe("routine grouping", () => {
  it("defaults to one combined routine with no accessories", () => {
    const layout = defaultCombinedLayout(lifts.map((lift) => lift.id));
    expect(layout.mode).toBe("combined");
    expect(layout.groups).toHaveLength(1);
    expect(layout.groups[0].liftIds).toEqual(["back-squat", "bench", "deadlift"]);
    expect(layout.groups[0].accessories).toEqual([]);
    expect(layout.groups[0].includeSuggestedAccessories).toBe(false);
    expect(layout.groups[0].name).toBe("AutoLoad - Back Squat, Barbell Bench Press & Deadlift");
  });

  it("builds default Hevy routine titles from the target lifts", () => {
    expect(defaultRoutineName(["bench"], lifts)).toBe("AutoLoad - Barbell Bench Press");
    expect(defaultRoutineName(["back-squat", "deadlift"], lifts)).toBe(
      "AutoLoad - Back Squat & Deadlift",
    );
    expect(defaultRoutineName(["back-squat", "bench", "deadlift"], lifts)).toBe(
      "AutoLoad - Back Squat, Barbell Bench Press & Deadlift",
    );
  });

  it("splits selected lifts across workout-day routines", () => {
    const layout = defaultSplitLayout(lifts);
    expect(layout.mode).toBe("split");
    expect(layout.groups).toHaveLength(3);
    expect(layout.groups.map((group) => group.liftIds)).toEqual([
      ["back-squat"],
      ["bench"],
      ["deadlift"],
    ]);
    expect(layout.groups.every((group) => group.accessories.length === 0)).toBe(true);
    expect(layout.groups.map((group) => group.name)).toEqual([
      "AutoLoad - Back Squat",
      "AutoLoad - Barbell Bench Press",
      "AutoLoad - Deadlift",
    ]);
  });

  it("lets a split assign squat and deadlift to the same day", () => {
    const layout = normalizeLayout(
      {
        mode: "split",
        groups: [
          {
            id: "day-1",
            name: "Bench",
            nameCustomized: true,
            liftIds: ["bench"],
            accessories: [],
          },
          {
            id: "day-2",
            name: "Squat + Deadlift",
            nameCustomized: true,
            liftIds: ["back-squat", "deadlift"],
            accessories: [],
          },
        ],
      },
      lifts.map((lift) => lift.id),
    );
    expect(layout.groups).toHaveLength(2);
    expect(layoutLiftIds(layout).sort()).toEqual(["back-squat", "bench", "deadlift"]);
    expect(layout.groups[1].liftIds).toEqual(["back-squat", "deadlift"]);
  });
});

describe("lift-specific suggested accessories", () => {
  it("gives each curated primary lift its own top 3 accessories", () => {
    expect(suggestedAccessoriesForLift("back-squat").map((item) => item.title)).toEqual([
      "Romanian Deadlift",
      "Bulgarian Split Squat",
      "Leg Press",
    ]);
    expect(suggestedAccessoriesForLift("bench").map((item) => item.title)).toEqual([
      "Incline Dumbbell Press",
      "Triceps Pushdown",
      "Chest Dip",
    ]);
    expect(suggestedAccessoriesForLift("deadlift").map((item) => item.title)).toEqual([
      "Romanian Deadlift",
      "Barbell Hip Thrust",
      "Back Extension",
    ]);
    expect(suggestedAccessoriesForLift("overhead-press").map((item) => item.title)).toEqual([
      "Lateral Raise",
      "Face Pull",
      "Incline Dumbbell Press",
    ]);
    expect(suggestedAccessoriesForLift("barbell-row").map((item) => item.title)).toEqual([
      "Lat Pulldown",
      "Face Pull",
      "Bicep Curl",
    ]);
    expect(suggestedAccessoriesForLift("front-squat").map((item) => item.title)).toEqual([
      "Bulgarian Split Squat",
      "Leg Extension",
      "Hanging Leg Raise",
    ]);
    expect(suggestedAccessoriesForLift("weighted-pull-up").map((item) => item.title)).toEqual([
      "Seated Cable Row",
      "Face Pull",
      "Hammer Curl",
    ]);
    expect(suggestedAccessoriesForLift("snatch").map((item) => item.title)).toEqual([
      "Overhead Squat",
      "Romanian Deadlift",
      "Back Extension",
    ]);
    expect(suggestedAccessoriesForLift("clean-jerk").map((item) => item.title)).toEqual([
      "Front Squat",
      "Push Press",
      "Romanian Deadlift",
    ]);
  });

  it("matches Back Squat accessories to lower-body Hevy templates and never Pull-Ups", () => {
    const matched = matchSuggestedAccessories(TEMPLATES, new Set(["squat"]), ["back-squat"]);
    expect(matched.map((item) => item.title)).toEqual([
      "Romanian Deadlift (Barbell)",
      "Bulgarian Split Squat",
      "Leg Press (Machine)",
    ]);
    expect(matched.some((item) => /pull up/i.test(item.title))).toBe(false);
  });

  it("matches fallback titles when punctuation differs", () => {
    const matched = matchSuggestedAccessories(
      [
        { id: "rdl", title: "Romanian Deadlift Barbell" },
        { id: "bss", title: "Bulgarian Split Squat (Dumbbell)" },
        { id: "lp", title: "Leg Press" },
        { id: "pullup", title: "Pull Up" },
      ],
      new Set(),
      ["back-squat"],
    );
    expect(matched.map((item) => item.title)).toEqual([
      "Romanian Deadlift Barbell",
      "Bulgarian Split Squat (Dumbbell)",
      "Leg Press",
    ]);
  });

  it("combines and deduplicates accessories for multi-lift routines", () => {
    expect(suggestedAccessoriesForLifts(["back-squat", "deadlift"]).map((item) => item.title)).toEqual([
      "Romanian Deadlift",
      "Bulgarian Split Squat",
      "Leg Press",
      "Barbell Hip Thrust",
      "Back Extension",
    ]);
    const matched = matchSuggestedAccessories(
      TEMPLATES,
      new Set(["squat", "deadlift"]),
      ["back-squat", "deadlift"],
    );
    expect(matched.map((item) => item.title)).toEqual([
      "Romanian Deadlift (Barbell)",
      "Bulgarian Split Squat",
      "Leg Press (Machine)",
      "Hip Thrust (Barbell)",
      "Back Extension (Hyperextension)",
    ]);
    expect(matched.some((item) => /pull up/i.test(item.title))).toBe(false);
  });

  it("does not suggest a primary lift that is already in the routine", () => {
    const matched = matchSuggestedAccessories(
      TEMPLATES,
      new Set(["clean-jerk", "front-squat"]),
      ["clean-jerk", "front-squat"],
    );
    expect(matched.map((item) => item.title)).toEqual([
      "Push Press",
      "Romanian Deadlift (Barbell)",
      "Bulgarian Split Squat",
      "Leg Extension (Machine)",
      "Hanging Leg Raise",
    ]);
    expect(matched.some((item) => item.title === "Front Squat (Barbell)")).toBe(false);
  });

  it("keeps suggested accessories off unless the user opts in", () => {
    const group = defaultCombinedLayout(["back-squat"]).groups[0];
    expect(groupAccessories(group, TEMPLATES, ["squat"])).toEqual([]);

    const optedIn = groupAccessories(
      { ...group, includeSuggestedAccessories: true },
      TEMPLATES,
      ["squat"],
    );
    expect(optedIn.map((item) => item.title)).toEqual([
      "Romanian Deadlift (Barbell)",
      "Bulgarian Split Squat",
      "Leg Press (Machine)",
    ]);
    expect(optedIn.some((item) => /pull up/i.test(item.title))).toBe(false);
  });
});
