export type WeightUnit = "lb" | "kg";
export type RoundingMode = "up" | "nearest";
export type PrilepinZoneId = "55-65" | "70-80" | "80-90" | "90+";
export type PrilepinStatus = "under" | "in-zone" | "optimal" | "over";
export type DeloadPlacement = "none" | "every4" | "end";
export type CyclePreset = "peak13" | "custom";

export interface RoundingConfig {
  unit: WeightUnit;
  increment: number;
  mode: RoundingMode;
}

export interface Lift {
  id: string;
  name: string;
  training1RM: number;
  exerciseTemplateId?: string;
  source?: "history" | "manual" | "demo";
  historyNote?: string;
}

export interface WeekPlan {
  week: number;
  sets: number | null;
  reps: number;
  relativeIntensity: number;
  deload: boolean;
  test: boolean;
}

export interface PrilepinZone {
  id: PrilepinZoneId;
  label: string;
  minPct: number;
  maxPct: number;
  repsPerSetMin: number;
  repsPerSetMax: number;
  optimal: number;
  totalMin: number;
  totalMax: number;
}

export interface PrilepinAssessment {
  zone: PrilepinZone;
  totalReps: number | null;
  status: PrilepinStatus;
  repsPerSetOk: boolean;
  recommendedSets: number;
  recommendedReps: number;
  summary: string;
}

export interface WeekResult extends WeekPlan {
  repMaxPct: number;
  pct1RM: number;
  totalReps: number | null;
  prilepin: PrilepinAssessment;
  weights: Record<string, number | null>;
}

export interface CycleConfig {
  preset: CyclePreset;
  weeks: number;
  startRI: number;
  endRI: number;
  deload: DeloadPlacement;
  includeTestWeek: boolean;
  rounding: RoundingConfig;
}

export interface MesocyclePlan {
  config: CycleConfig;
  lifts: Lift[];
  weeks: WeekResult[];
  routineLayout?: import("../routines/grouping").RoutineLayout;
}

export interface HistorySet {
  weight: number;
  reps: number;
  warmup?: boolean;
  date?: string;
}

export const DEFAULT_ROUNDING_LB: RoundingConfig = {
  unit: "lb",
  increment: 5,
  mode: "up",
};

export const DEFAULT_ROUNDING_KG: RoundingConfig = {
  unit: "kg",
  increment: 2.5,
  mode: "up",
};
