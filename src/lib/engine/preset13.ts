import type { Lift, WeekPlan } from "./types";

/** Proven 13-week phased strength peak: RI 82% → 97%, deloads, then a 1RM test. */
export const PEAK_13_WEEKS: WeekPlan[] = [
  { week: 1, sets: 4, reps: 6, relativeIntensity: 0.82, deload: false, test: false },
  { week: 2, sets: 4, reps: 6, relativeIntensity: 0.85, deload: false, test: false },
  { week: 3, sets: 4, reps: 5, relativeIntensity: 0.88, deload: false, test: false },
  { week: 4, sets: 4, reps: 6, relativeIntensity: 0.7, deload: true, test: false },
  { week: 5, sets: 3, reps: 5, relativeIntensity: 0.9, deload: false, test: false },
  { week: 6, sets: 4, reps: 4, relativeIntensity: 0.92, deload: false, test: false },
  { week: 7, sets: 4, reps: 3, relativeIntensity: 0.94, deload: false, test: false },
  { week: 8, sets: 3, reps: 5, relativeIntensity: 0.7, deload: true, test: false },
  { week: 9, sets: 4, reps: 3, relativeIntensity: 0.95, deload: false, test: false },
  { week: 10, sets: 4, reps: 2, relativeIntensity: 0.96, deload: false, test: false },
  { week: 11, sets: 3, reps: 1, relativeIntensity: 0.97, deload: false, test: false },
  { week: 12, sets: 4, reps: 3, relativeIntensity: 0.7, deload: true, test: false },
  { week: 13, sets: 1, reps: 1, relativeIntensity: 1.0, deload: false, test: true },
];

export const PEAK_TRAINING_1RMS: Record<string, number> = {
  Squat: 295,
  Deadlift: 405,
  Bench: 275,
  "Front Squat": 225,
  "Push Press": 150,
  "SG DL": 225,
  Snatch: 135,
  "Clean & Jerk": 165,
  "Overhead Squat": 150,
};

export const PEAK_LIFTS: Lift[] = Object.entries(PEAK_TRAINING_1RMS).map(
  ([name, training1RM]) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    training1RM,
    source: "demo",
  }),
);

/** Expected week-by-week target weights for the 13-week peak, rounded up to 5 lb. */
export const PEAK_WEIGHTS: Record<string, Array<number | "TEST">> = {
  Squat: [210, 215, 230, 180, 235, 245, 260, 180, 265, 270, 290, 195, "TEST"],
  Deadlift: [285, 295, 315, 245, 320, 340, 355, 250, 360, 370, 395, 265, "TEST"],
  Bench: [195, 200, 215, 165, 220, 230, 245, 170, 245, 255, 270, 180, "TEST"],
  "Front Squat": [160, 165, 175, 135, 180, 190, 200, 140, 200, 210, 220, 150, 225],
  "Push Press": [105, 110, 115, 90, 120, 125, 135, 95, 135, 140, 150, 100, "TEST"],
  "SG DL": [160, 165, 175, 135, 180, 190, 200, 140, 200, 210, 220, 150, 225],
  Snatch: [95, 100, 105, 85, 110, 115, 120, 85, 120, 125, 135, 90, 135],
  "Clean & Jerk": [120, 120, 130, 100, 130, 140, 145, 105, 150, 155, 165, 110, 165],
  "Overhead Squat": [105, 110, 115, 90, 120, 125, 135, 95, 135, 140, 150, 100, 150],
};
