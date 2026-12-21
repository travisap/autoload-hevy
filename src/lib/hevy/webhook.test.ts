import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseWebhookPayload, verifyHevySignature } from "./webhook";
import { buildRollingRoutine } from "../routine";
import { peak13Plan } from "../engine";
import { DEMO_BASE_ROUTINE, DEMO_LIFTS } from "../demo-data";
import { defaultCombinedLayout, defaultSplitLayout } from "../routines/grouping";

describe("Hevy webhook signature", () => {
  it("accepts a valid HMAC and rejects tampering", () => {
    const secret = "test-secret";
    const body = JSON.stringify({
      type: "workout.created",
      workoutId: "abc",
      userId: "user-1",
    });
    const signature =
      "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyHevySignature(body, signature, secret)).toBe(true);
    expect(verifyHevySignature(body + " ", signature, secret)).toBe(false);
    expect(verifyHevySignature(body, "sha256=deadbeef", secret)).toBe(false);
  });

  it("parses workout.created payloads", () => {
    expect(
      parseWebhookPayload(
        JSON.stringify({
          type: "workout.created",
          workoutId: "w1",
          userId: "u1",
        }),
      ),
    ).toEqual({ type: "workout.created", workoutId: "w1", userId: "u1" });
    expect(parseWebhookPayload("{")).toBeNull();
  });
});

describe("rolling routine merge", () => {
  const lifts = DEMO_LIFTS.filter((lift) =>
    ["back-squat", "bench", "deadlift"].includes(lift.id),
  );

  it("creates a clean routine with only the selected 1RM lifts by default", () => {
    const plan = peak13Plan(lifts);
    const layout = defaultCombinedLayout(lifts.map((lift) => lift.id));
    const draft = buildRollingRoutine({
      plan,
      week: plan.weeks[0],
      unit: "lb",
      cycleName: layout.groups[0].name,
      title: layout.groups[0].name,
      liftIds: layout.groups[0].liftIds,
      accessories: layout.groups[0].accessories,
    });

    expect(draft.title).toBe("AutoLoad - Back Squat, Barbell Bench Press & Deadlift");

    expect(draft.exercises.map((exercise) => exercise.exercise_template_id)).toEqual([
      "demo-back-squat",
      "demo-bench",
      "demo-deadlift",
    ]);
    expect(draft.exercises.some((exercise) => exercise.exercise_template_id === "demo-pullup")).toBe(
      false,
    );
  });

  it("builds split workout-day routines from the assigned lifts", () => {
    const plan = peak13Plan(lifts);
    const layout = defaultSplitLayout(lifts);
    layout.groups = [
      { ...layout.groups[1], id: "bench-day", name: "Bench", liftIds: ["bench"] },
      {
        ...layout.groups[0],
        id: "lower-day",
        name: "Squat + Deadlift",
        liftIds: ["back-squat", "deadlift"],
      },
    ];

    const benchDay = buildRollingRoutine({
      plan,
      week: plan.weeks[0],
      unit: "lb",
      cycleName: layout.groups[0].name,
      title: layout.groups[0].name,
      liftIds: layout.groups[0].liftIds,
      accessories: [],
    });
    const lowerDay = buildRollingRoutine({
      plan,
      week: plan.weeks[0],
      unit: "lb",
      cycleName: layout.groups[1].name,
      title: layout.groups[1].name,
      liftIds: layout.groups[1].liftIds,
      accessories: [],
    });

    expect(benchDay.exercises.map((exercise) => exercise.exercise_template_id)).toEqual([
      "demo-bench",
    ]);
    expect(lowerDay.exercises.map((exercise) => exercise.exercise_template_id)).toEqual([
      "demo-back-squat",
      "demo-deadlift",
    ]);
  });

  it("updates periodized lifts and leaves accessories untouched", () => {
    const plan = peak13Plan(lifts);
    const draft = buildRollingRoutine({
      plan,
      week: plan.weeks[0],
      unit: "lb",
      liftIds: lifts.map((lift) => lift.id),
      base: {
        id: DEMO_BASE_ROUTINE.id,
        title: DEMO_BASE_ROUTINE.title,
        notes: DEMO_BASE_ROUTINE.notes,
        exercises: DEMO_BASE_ROUTINE.exercises.map((exercise) => ({
          exercise_template_id: exercise.exerciseTemplateId,
          title: exercise.title,
          rest_seconds: exercise.restSeconds,
          notes: exercise.notes,
          sets: exercise.sets.map((set) => ({
            type: set.type,
            weight_kg: set.weight,
            reps: set.reps,
          })),
        })),
      },
    });

    const squat = draft.exercises.find((ex) => ex.exercise_template_id === "demo-back-squat")!;
    const pullup = draft.exercises.find((ex) => ex.exercise_template_id === "demo-pullup")!;
    expect(squat.notes).toContain("Wk 1");
    expect(squat.notes).toContain("210 lb");
    expect(squat.sets.filter((set) => set.type === "normal")).toHaveLength(4);
    expect(pullup.notes).toBe("Keep these accessories as-is.");
    expect(pullup.sets).toHaveLength(3);
  });
});
