import type { RoundingConfig, RoundingMode, WeightUnit } from "./types";

export const LB_PER_KG = 2.2046226218;

export function defaultIncrement(unit: WeightUnit): number {
  return unit === "lb" ? 5 : 2.5;
}

export function roundWeight(
  raw: number,
  increment: number,
  mode: RoundingMode,
): number {
  if (increment <= 0) {
    throw new Error("Weight increment must be positive");
  }
  const scaled = raw / increment;
  const rounded =
    mode === "up"
      ? Math.ceil(scaled - 1e-10)
      : Math.round(scaled + Number.EPSILON);
  return Number((rounded * increment).toFixed(4));
}

export function targetWeight(
  pct1RM: number,
  training1RM: number,
  rounding: RoundingConfig,
): number {
  return roundWeight(pct1RM * training1RM, rounding.increment, rounding.mode);
}

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG;
}

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function toKg(weight: number, unit: WeightUnit): number {
  return unit === "kg" ? weight : lbToKg(weight);
}

export function fromKg(weightKg: number, unit: WeightUnit): number {
  return unit === "kg" ? weightKg : kgToLb(weightKg);
}

/** Hevy stores kilograms. Round to 2 decimals after unit conversion. */
export function toHevyKg(weight: number, unit: WeightUnit): number {
  return Number(toKg(weight, unit).toFixed(2));
}

export function formatWeight(weight: number, unit: WeightUnit): string {
  const digits = Number.isInteger(weight) ? 0 : 1;
  return `${weight.toFixed(digits)} ${unit}`;
}

export function formatPct(value: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round((value * 100 + 1e-8) * factor) / factor;
  return `${rounded.toFixed(digits)}%`;
}
