import { describe, expect, it } from "vitest";
import { collectAllPages } from "./paginate";

describe("Hevy pagination", () => {
  it("fetches every exercise_templates page, not just page 1", async () => {
    const pages: Record<number, { page_count: number; exercise_templates: Array<{ id: string; title: string }> }> = {
      1: {
        page_count: 3,
        exercise_templates: [{ id: "1", title: "Bench Press (Barbell)" }],
      },
      2: {
        page_count: 3,
        exercise_templates: [{ id: "2", title: "Squat (Barbell)" }],
      },
      3: {
        page_count: 3,
        exercise_templates: [{ id: "3", title: "Deadlift (Barbell)" }],
      },
    };

    const templates = await collectAllPages<{ id: string; title: string }>(
      async (page) => pages[page],
      "exercise_templates",
      1,
    );

    expect(templates.map((item) => item.title)).toEqual([
      "Bench Press (Barbell)",
      "Squat (Barbell)",
      "Deadlift (Barbell)",
    ]);
  });

  it("keeps paging when page_count is missing until a short page arrives", async () => {
    const pages: Record<number, { exercise_templates: Array<{ id: string }> }> = {
      1: { exercise_templates: [{ id: "a" }, { id: "b" }] },
      2: { exercise_templates: [{ id: "c" }, { id: "d" }] },
      3: { exercise_templates: [{ id: "e" }] },
    };

    const templates = await collectAllPages<{ id: string }>(
      async (page) => pages[page] ?? { exercise_templates: [] },
      "exercise_templates",
      2,
    );

    expect(templates.map((item) => item.id)).toEqual(["a", "b", "c", "d", "e"]);
  });
});
