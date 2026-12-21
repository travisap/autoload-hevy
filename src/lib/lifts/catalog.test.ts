import { describe, expect, it } from "vitest";
import {
  CURATED_LIFTS,
  filterCuratedLifts,
  matchCuratedCatalog,
  matchCuratedLift,
  type CatalogTemplate,
} from "./catalog";

const HEVY_CATALOG: CatalogTemplate[] = [
  { id: "bench-db", title: "Bench Press (Dumbbell)", equipment: "dumbbell" },
  { id: "bench-incline", title: "Incline Bench Press (Barbell)", equipment: "barbell" },
  { id: "bench", title: "Bench Press (Barbell)", equipment: "barbell" },
  { id: "rdl", title: "Romanian Deadlift (Barbell)", equipment: "barbell" },
  { id: "snatch-grip-dl", title: "Snatch Grip Deadlift", equipment: "barbell" },
  { id: "squat", title: "Squat (Barbell)", equipment: "barbell" },
  { id: "front-squat", title: "Front Squat (Barbell)", equipment: "barbell" },
  { id: "deadlift", title: "Deadlift (Barbell)", equipment: "barbell" },
  { id: "sumo", title: "Sumo Deadlift (Barbell)", equipment: "barbell" },
  { id: "ohp", title: "Overhead Press (Barbell)", equipment: "barbell" },
  { id: "push-press", title: "Push Press (Barbell)", equipment: "barbell" },
  { id: "row", title: "Bent Over Row (Barbell)", equipment: "barbell" },
  { id: "pendlay", title: "Pendlay Row (Barbell)", equipment: "barbell" },
  { id: "pullup", title: "Pull Up", equipment: "none" },
  { id: "weighted-pullup", title: "Pull Up (Weighted)", equipment: "none" },
  { id: "chin", title: "Chin Up", equipment: "none" },
  { id: "snatch", title: "Snatch", equipment: "barbell" },
  { id: "power-snatch", title: "Power Snatch", equipment: "barbell" },
  { id: "cj", title: "Clean and Jerk", equipment: "barbell" },
  { id: "power-clean", title: "Power Clean", equipment: "barbell" },
  { id: "clean", title: "Clean (Barbell)", equipment: "barbell" },
  { id: "curl", title: "Bicep Curl (Barbell)", equipment: "barbell" },
];

describe("curated 1RM catalog", () => {
  it("exposes only the nine curated strength lifts in three groups", () => {
    expect(CURATED_LIFTS).toHaveLength(9);
    expect(CURATED_LIFTS.map((lift) => lift.id)).toEqual([
      "back-squat",
      "bench",
      "deadlift",
      "overhead-press",
      "barbell-row",
      "front-squat",
      "weighted-pull-up",
      "snatch",
      "clean-jerk",
    ]);
  });

  it("matches real Hevy template titles for every curated lift", () => {
    const matched = matchCuratedCatalog(HEVY_CATALOG);
    expect(Object.fromEntries(matched.map((lift) => [lift.id, lift.matchedTitle]))).toEqual({
      "back-squat": "Squat (Barbell)",
      bench: "Bench Press (Barbell)",
      deadlift: "Deadlift (Barbell)",
      "overhead-press": "Overhead Press (Barbell)",
      "barbell-row": "Bent Over Row (Barbell)",
      "front-squat": "Front Squat (Barbell)",
      "weighted-pull-up": "Pull Up (Weighted)",
      snatch: "Snatch",
      "clean-jerk": "Clean and Jerk",
    });
    expect(matched.every((lift) => lift.exerciseTemplateId && !lift.unmatched)).toBe(true);
  });

  it("does not confuse close variants with the primary 1RM lift", () => {
    const bench = CURATED_LIFTS.find((lift) => lift.id === "bench")!;
    const squat = CURATED_LIFTS.find((lift) => lift.id === "back-squat")!;
    const deadlift = CURATED_LIFTS.find((lift) => lift.id === "deadlift")!;
    const snatch = CURATED_LIFTS.find((lift) => lift.id === "snatch")!;
    const press = CURATED_LIFTS.find((lift) => lift.id === "overhead-press")!;

    expect(matchCuratedLift(bench, HEVY_CATALOG)?.id).toBe("bench");
    expect(matchCuratedLift(squat, HEVY_CATALOG)?.id).toBe("squat");
    expect(matchCuratedLift(deadlift, HEVY_CATALOG)?.id).toBe("deadlift");
    expect(matchCuratedLift(snatch, HEVY_CATALOG)?.title).toBe("Snatch");
    expect(matchCuratedLift(press, HEVY_CATALOG)?.title).toBe("Overhead Press (Barbell)");
  });

  it("still matches later-page templates after the full catalog is assembled", () => {
    const page1 = HEVY_CATALOG.slice(0, 3);
    const laterPages = HEVY_CATALOG.slice(3);
    expect(matchCuratedCatalog(page1).find((lift) => lift.id === "back-squat")?.unmatched).toBe(
      true,
    );
    const full = matchCuratedCatalog([...page1, ...laterPages]);
    expect(full.find((lift) => lift.id === "back-squat")?.matchedTitle).toBe("Squat (Barbell)");
    expect(full.find((lift) => lift.id === "deadlift")?.matchedTitle).toBe("Deadlift (Barbell)");
  });

  it("filters curated lifts by search text", () => {
    const matched = matchCuratedCatalog(HEVY_CATALOG);
    expect(filterCuratedLifts(matched, "bench").map((lift) => lift.id)).toEqual(["bench"]);
    expect(filterCuratedLifts(matched, "squat").map((lift) => lift.id)).toEqual([
      "back-squat",
      "front-squat",
    ]);
    expect(filterCuratedLifts(matched, "olympic").map((lift) => lift.group)).toEqual([
      "olympic",
      "olympic",
    ]);
  });
});
