import { describe, expect, it } from "vitest";
import {
  defaultCombinedLayout,
  defaultRoutineName,
  defaultSplitLayout,
  groupAccessories,
  layoutLiftIds,
  normalizeLayout,
} from "./grouping";

const lifts = [
  { id: "back-squat", name: "Back Squat" },
  { id: "bench", name: "Barbell Bench Press" },
  { id: "deadlift", name: "Deadlift" },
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

  it("keeps suggested accessories off unless the user opts in", () => {
    const templates = [
      { id: "pullup", title: "Pull Up" },
      { id: "row", title: "Bent Over Row (Barbell)" },
      { id: "plank", title: "Plank" },
    ];
    const group = defaultCombinedLayout(["bench"]).groups[0];
    expect(groupAccessories(group, templates, ["bench-template"])).toEqual([]);

    const optedIn = groupAccessories(
      { ...group, includeSuggestedAccessories: true },
      templates,
      ["bench-template"],
    );
    expect(optedIn.map((item) => item.title)).toEqual([
      "Pull Up",
      "Bent Over Row (Barbell)",
      "Plank",
    ]);
  });
});
