import { PEAK_LIFTS } from "./engine";
import type { HistorySet, Lift } from "./engine";

export interface DemoExercise {
  id: string;
  title: string;
  liftId?: string;
  accessory?: boolean;
}

export interface DemoRoutine {
  id: string;
  title: string;
  notes: string;
  exercises: Array<{
    exerciseTemplateId: string;
    title: string;
    restSeconds: number;
    notes: string;
    sets: Array<{ type: "normal" | "warmup"; weight: number | null; reps: number | null }>;
  }>;
}

export const DEMO_USER = {
  username: "demo_lifter",
  name: "Demo Lifter",
  weightUnit: "lb" as const,
};

export const DEMO_LIFTS: Lift[] = PEAK_LIFTS.map((lift) => ({
  ...lift,
  exerciseTemplateId: `demo-${lift.id}`,
  source: "demo",
}));

export const DEMO_HISTORY: Record<string, HistorySet[]> = {
  squat: [
    { weight: 135, reps: 5, warmup: true, date: "2026-12-12" },
    { weight: 225, reps: 5, date: "2026-12-12" },
    { weight: 255, reps: 3, date: "2026-12-12" },
    { weight: 275, reps: 1, date: "2026-12-05" },
  ],
  deadlift: [
    { weight: 225, reps: 5, warmup: true, date: "2026-12-10" },
    { weight: 315, reps: 5, date: "2026-12-10" },
    { weight: 365, reps: 3, date: "2026-12-10" },
    { weight: 385, reps: 1, date: "2026-12-03" },
  ],
  bench: [
    { weight: 135, reps: 8, warmup: true, date: "2026-12-11" },
    { weight: 225, reps: 5, date: "2026-12-11" },
    { weight: 245, reps: 3, date: "2026-12-11" },
    { weight: 255, reps: 1, date: "2026-12-04" },
  ],
  "front-squat": [
    { weight: 185, reps: 5, date: "2026-12-09" },
    { weight: 205, reps: 3, date: "2026-12-09" },
  ],
  "push-press": [
    { weight: 115, reps: 5, date: "2026-12-08" },
    { weight: 135, reps: 3, date: "2026-12-08" },
  ],
  "sg-dl": [{ weight: 205, reps: 5, date: "2026-12-07" }],
  snatch: [
    { weight: 95, reps: 3, date: "2026-12-06" },
    { weight: 125, reps: 1, date: "2026-12-06" },
  ],
  "clean-jerk": [
    { weight: 135, reps: 2, date: "2026-12-06" },
    { weight: 155, reps: 1, date: "2026-12-06" },
  ],
  "overhead-squat": [{ weight: 135, reps: 3, date: "2026-12-06" }],
};

export const DEMO_TEMPLATES: DemoExercise[] = [
  { id: "demo-squat", title: "Squat (Barbell)", liftId: "squat" },
  { id: "demo-deadlift", title: "Deadlift (Barbell)", liftId: "deadlift" },
  { id: "demo-bench", title: "Bench Press (Barbell)", liftId: "bench" },
  { id: "demo-front-squat", title: "Front Squat (Barbell)", liftId: "front-squat" },
  { id: "demo-push-press", title: "Push Press (Barbell)", liftId: "push-press" },
  { id: "demo-sg-dl", title: "Snatch Grip Deadlift", liftId: "sg-dl" },
  { id: "demo-snatch", title: "Snatch", liftId: "snatch" },
  { id: "demo-clean-jerk", title: "Clean and Jerk", liftId: "clean-jerk" },
  { id: "demo-overhead-squat", title: "Overhead Squat", liftId: "overhead-squat" },
  { id: "demo-pullup", title: "Pull Up", accessory: true },
  { id: "demo-row", title: "Bent Over Row (Barbell)", accessory: true },
  { id: "demo-plank", title: "Plank", accessory: true },
];

export const DEMO_BASE_ROUTINE: DemoRoutine = {
  id: "demo-routine-strength",
  title: "Sunday Strength",
  notes: "Main lifts plus accessories.",
  exercises: [
    {
      exerciseTemplateId: "demo-squat",
      title: "Squat (Barbell)",
      restSeconds: 180,
      notes: "",
      sets: [
        { type: "warmup", weight: 135, reps: 5 },
        { type: "normal", weight: 225, reps: 5 },
        { type: "normal", weight: 225, reps: 5 },
        { type: "normal", weight: 225, reps: 5 },
      ],
    },
    {
      exerciseTemplateId: "demo-bench",
      title: "Bench Press (Barbell)",
      restSeconds: 150,
      notes: "",
      sets: [
        { type: "normal", weight: 185, reps: 5 },
        { type: "normal", weight: 185, reps: 5 },
        { type: "normal", weight: 185, reps: 5 },
      ],
    },
    {
      exerciseTemplateId: "demo-deadlift",
      title: "Deadlift (Barbell)",
      restSeconds: 180,
      notes: "",
      sets: [
        { type: "normal", weight: 275, reps: 5 },
        { type: "normal", weight: 275, reps: 5 },
      ],
    },
    {
      exerciseTemplateId: "demo-pullup",
      title: "Pull Up",
      restSeconds: 90,
      notes: "Keep these accessories as-is.",
      sets: [
        { type: "normal", weight: null, reps: 8 },
        { type: "normal", weight: null, reps: 8 },
        { type: "normal", weight: null, reps: 8 },
      ],
    },
    {
      exerciseTemplateId: "demo-plank",
      title: "Plank",
      restSeconds: 60,
      notes: "Brace hard.",
      sets: [
        { type: "normal", weight: null, reps: null },
        { type: "normal", weight: null, reps: null },
      ],
    },
  ],
};

export const DEFAULT_DEMO_LIFT_IDS = ["squat", "bench", "deadlift"];
