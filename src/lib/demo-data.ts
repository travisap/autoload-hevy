import { CURATED_LIFTS, DEFAULT_SELECTED_LIFT_IDS } from "./lifts/catalog";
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

const DEMO_PEAK_1RMS: Record<string, number> = {
  "back-squat": 295,
  bench: 275,
  deadlift: 405,
  "overhead-press": 150,
  "barbell-row": 185,
  "front-squat": 225,
  "weighted-pull-up": 45,
  snatch: 135,
  "clean-jerk": 165,
};

export const DEMO_LIFTS: Array<Lift & { group: (typeof CURATED_LIFTS)[number]["group"]; matchedTitle: string }> =
  CURATED_LIFTS.map((lift) => ({
    id: lift.id,
    name: lift.name,
    group: lift.group,
    training1RM: DEMO_PEAK_1RMS[lift.id] ?? 0,
    exerciseTemplateId: `demo-${lift.id}`,
    matchedTitle: demoTitleFor(lift.id),
    source: "demo",
  }));

function demoTitleFor(id: string): string {
  switch (id) {
    case "back-squat":
      return "Squat (Barbell)";
    case "bench":
      return "Bench Press (Barbell)";
    case "deadlift":
      return "Deadlift (Barbell)";
    case "overhead-press":
      return "Overhead Press (Barbell)";
    case "barbell-row":
      return "Bent Over Row (Barbell)";
    case "front-squat":
      return "Front Squat (Barbell)";
    case "weighted-pull-up":
      return "Pull Up (Weighted)";
    case "snatch":
      return "Snatch";
    case "clean-jerk":
      return "Clean and Jerk";
    default:
      return id;
  }
}

export const DEMO_HISTORY: Record<string, HistorySet[]> = {
  "back-squat": [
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
  "overhead-press": [
    { weight: 95, reps: 5, date: "2026-12-08" },
    { weight: 115, reps: 3, date: "2026-12-08" },
  ],
  "barbell-row": [{ weight: 155, reps: 5, date: "2026-12-07" }],
  "weighted-pull-up": [{ weight: 25, reps: 5, date: "2026-12-07" }],
  snatch: [
    { weight: 95, reps: 3, date: "2026-12-06" },
    { weight: 125, reps: 1, date: "2026-12-06" },
  ],
  "clean-jerk": [
    { weight: 135, reps: 2, date: "2026-12-06" },
    { weight: 155, reps: 1, date: "2026-12-06" },
  ],
};

export const DEMO_TEMPLATES: DemoExercise[] = [
  ...DEMO_LIFTS.map((lift) => ({
    id: lift.exerciseTemplateId as string,
    title: lift.matchedTitle,
    liftId: lift.id,
  })),
  { id: "demo-pullup", title: "Pull Up", accessory: true },
  { id: "demo-plank", title: "Plank", accessory: true },
  { id: "demo-rdl-barbell", title: "Romanian Deadlift (Barbell)", accessory: true },
  { id: "demo-rdl-dumbbell", title: "Romanian Deadlift (Dumbbell)", accessory: true },
  { id: "demo-bulgarian", title: "Bulgarian Split Squat", accessory: true },
  { id: "demo-leg-press", title: "Leg Press (Machine)", accessory: true },
  { id: "demo-incline-db", title: "Incline Bench Press (Dumbbell)", accessory: true },
  { id: "demo-pushdown", title: "Triceps Pushdown", accessory: true },
  { id: "demo-chest-dip", title: "Chest Dip", accessory: true },
  { id: "demo-triceps-dip", title: "Triceps Dip", accessory: true },
  { id: "demo-hip-thrust", title: "Hip Thrust (Barbell)", accessory: true },
  { id: "demo-back-extension", title: "Back Extension (Hyperextension)", accessory: true },
  { id: "demo-lateral-raise", title: "Lateral Raise (Dumbbell)", accessory: true },
  { id: "demo-face-pull", title: "Face Pull", accessory: true },
  { id: "demo-lat-pulldown", title: "Lat Pulldown (Cable)", accessory: true },
  { id: "demo-curl-db", title: "Bicep Curl (Dumbbell)", accessory: true },
  { id: "demo-curl", title: "Bicep Curl (Barbell)", accessory: true },
  { id: "demo-leg-extension", title: "Leg Extension (Machine)", accessory: true },
  { id: "demo-hanging-leg-raise", title: "Hanging Leg Raise", accessory: true },
  { id: "demo-seated-row", title: "Seated Cable Row - V Grip (Cable)", accessory: true },
  { id: "demo-hammer-curl", title: "Hammer Curl (Dumbbell)", accessory: true },
  { id: "demo-ohs", title: "Overhead Squat (Barbell)", accessory: true },
  { id: "demo-push-press", title: "Push Press", accessory: true },
  { id: "demo-lunge", title: "Lunge (Dumbbell)", accessory: true },
];

export const DEMO_BASE_ROUTINE: DemoRoutine = {
  id: "demo-routine-strength",
  title: "Sunday Strength",
  notes: "Main lifts plus accessories added in Hevy.",
  exercises: [
    {
      exerciseTemplateId: "demo-back-squat",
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

export const DEFAULT_DEMO_LIFT_IDS = DEFAULT_SELECTED_LIFT_IDS;
