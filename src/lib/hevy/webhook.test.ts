import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseWebhookPayload, verifyHevySignature } from "./webhook";
import { buildRollingRoutine } from "../routine";
import { peak13Plan, PEAK_LIFTS } from "../engine";
import { DEMO_BASE_ROUTINE } from "../demo-data";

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
  it("updates periodized lifts and leaves accessories untouched", () => {
    const lifts = PEAK_LIFTS.filter((lift) =>
      ["squat", "bench", "deadlift"].includes(lift.id),
    ).map((lift) => ({ ...lift, exerciseTemplateId: `demo-${lift.id}` }));
    const plan = peak13Plan(lifts);
    const draft = buildRollingRoutine({
      plan,
      week: plan.weeks[0],
      unit: "lb",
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

    const squat = draft.exercises.find((ex) => ex.exercise_template_id === "demo-squat")!;
    const pullup = draft.exercises.find((ex) => ex.exercise_template_id === "demo-pullup")!;
    expect(squat.notes).toContain("Wk 1");
    expect(squat.notes).toContain("210 lb");
    expect(squat.sets.filter((set) => set.type === "normal")).toHaveLength(4);
    expect(pullup.notes).toBe("Keep these accessories as-is.");
    expect(pullup.sets).toHaveLength(3);
  });
});
