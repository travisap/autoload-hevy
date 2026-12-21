import { describe, expect, it } from "vitest";
import {
  formatPct,
  PEAK_13_WEEKS,
  PEAK_LIFTS,
  PEAK_TRAINING_1RMS,
  PEAK_WEIGHTS,
  REP_MAX_CHART,
  assessPrilepin,
  bestTraining1RM,
  estimate1RM,
  generatePlan,
  peak13Plan,
  percentOf1RM,
  recommendSetsReps,
  repMaxPct,
  roundWeight,
  targetWeight,
  toHevyKg,
  updateWeekPlan,
} from "./index";
import { DEFAULT_ROUNDING_KG, DEFAULT_ROUNDING_LB } from "./types";

describe("Rep Max Chart", () => {
  it("matches the published rep-max percentages", () => {
    expect(REP_MAX_CHART).toEqual({
      1: 1.0,
      2: 0.95,
      3: 0.93,
      4: 0.9,
      5: 0.87,
      6: 0.85,
      7: 0.83,
      8: 0.8,
      9: 0.77,
      10: 0.75,
    });
  });

  it("inverts the chart for Training 1RM estimates", () => {
    expect(estimate1RM(210, 6)).toBeCloseTo(210 / 0.85, 8);
    expect(repMaxPct(5)).toBe(0.87);
  });
});

describe("core formula and rounding", () => {
  it("computes % of 1RM as Rep Max × Relative Intensity", () => {
    expect(percentOf1RM(6, 0.82)).toBeCloseTo(0.697, 10);
    expect(percentOf1RM(5, 0.88)).toBeCloseTo(0.7656, 10);
    expect(percentOf1RM(1, 0.97)).toBeCloseTo(0.97, 10);
    expect(formatPct(0.85 * 0.85)).toBe("72.3%");
    expect(formatPct(0.7225)).toBe("72.3%");
    expect(formatPct(0.697)).toBe("69.7%");
    expect(formatPct(0.7656)).toBe("76.6%");
  });

  it("rounds up to the next 5 lb plate jump", () => {
    expect(roundWeight(205.615, 5, "up")).toBe(210);
    expect(roundWeight(115.005, 5, "up")).toBe(120);
    expect(roundWeight(210, 5, "up")).toBe(210);
  });

  it("supports nearest rounding and 2.5 kg increments", () => {
    expect(roundWeight(205.615, 5, "nearest")).toBe(205);
    expect(targetWeight(0.697, 133.8, DEFAULT_ROUNDING_KG)).toBe(95);
    expect(roundWeight(93.4, 2.5, "up")).toBe(95);
    expect(roundWeight(93.4, 2.5, "nearest")).toBe(92.5);
  });
});

describe("13-week phased strength peak", () => {
  const plan = peak13Plan(PEAK_LIFTS, DEFAULT_ROUNDING_LB);

  it("uses the exact week template", () => {
    expect(plan.weeks).toHaveLength(13);
    expect(plan.weeks.map((w) => [w.sets, w.reps, w.relativeIntensity, w.deload, w.test])).toEqual(
      PEAK_13_WEEKS.map((w) => [w.sets, w.reps, w.relativeIntensity, w.deload, w.test]),
    );
  });

  it("reproduces Squat week-by-week target weights", () => {
    const squat = plan.lifts.find((l) => l.name === "Squat")!;
    const weights = plan.weeks.map((w) => w.weights[squat.id]);
    expect(weights.slice(0, 12)).toEqual([
      210, 215, 230, 180, 235, 245, 260, 180, 265, 270, 290, 195,
    ]);
    expect(weights[0]).toBe(210);
    expect(weights[1]).toBe(215);
    expect(weights[2]).toBe(230);
    expect(weights[3]).toBe(180);
  });

  it("reproduces every peak lift target weight", () => {
    for (const lift of PEAK_LIFTS) {
      const expected = PEAK_WEIGHTS[lift.name];
      plan.weeks.forEach((week, index) => {
        const expectedValue = expected[index];
        if (expectedValue === "TEST") {
          expect(week.test).toBe(true);
          expect(week.weights[lift.id]).toBe(
            targetWeight(1, PEAK_TRAINING_1RMS[lift.name], DEFAULT_ROUNDING_LB),
          );
        } else {
          expect(week.weights[lift.id]).toBe(expectedValue);
        }
      });
    }
  });

  it("computes week 3 squat note inputs", () => {
    const week3 = plan.weeks[2];
    expect(week3.pct1RM).toBeCloseTo(0.7656, 10);
    expect(week3.relativeIntensity).toBe(0.88);
    expect(week3.sets).toBe(4);
    expect(week3.reps).toBe(5);
  });
});

describe("Prilepin chart", () => {
  it("flags peak week 1 as optimal 24-rep volume", () => {
    const assessment = assessPrilepin(0.697, 4, 6);
    expect(assessment.zone.id).toBe("55-65");
    expect(assessment.status).toBe("optimal");
    expect(assessment.totalReps).toBe(24);
  });

  it("recommends valid sets × reps inside each zone", () => {
    for (const pct of [0.6, 0.75, 0.85, 0.93]) {
      const rec = recommendSetsReps(pct);
      const assessment = assessPrilepin(pct, rec.sets, rec.reps);
      expect(assessment.repsPerSetOk).toBe(true);
      expect(["in-zone", "optimal"]).toContain(assessment.status);
    }
  });
});

describe("custom generator", () => {
  it("ramps RI from 80% to 92% and can insert deload + test weeks", () => {
    const plan = generatePlan(
      {
        preset: "custom",
        weeks: 6,
        startRI: 0.8,
        endRI: 0.92,
        deload: "every4",
        includeTestWeek: true,
        rounding: DEFAULT_ROUNDING_LB,
      },
      PEAK_LIFTS.slice(0, 3),
    );
    expect(plan.weeks).toHaveLength(6);
    expect(plan.weeks[3].deload).toBe(true);
    expect(plan.weeks[3].relativeIntensity).toBe(0.7);
    expect(plan.weeks[5].test).toBe(true);
    const working = plan.weeks.filter((w) => !w.deload && !w.test);
    expect(working[0].relativeIntensity).toBeCloseTo(0.8, 5);
    expect(working[working.length - 1].relativeIntensity).toBeCloseTo(0.92, 5);
  });

  it("lets the lifter edit a week and recomputes weights", () => {
    const plan = peak13Plan(PEAK_LIFTS.slice(0, 1));
    const edited = updateWeekPlan(plan, 1, { relativeIntensity: 0.85 });
    const squat = edited.lifts[0];
    expect(edited.weeks[0].weights[squat.id]).toBe(215);
  });
});

describe("history prefill and units", () => {
  it("picks the best working set and ignores warmups", () => {
    const best = bestTraining1RM([
      { weight: 185, reps: 5, warmup: true },
      { weight: 225, reps: 5 },
      { weight: 245, reps: 3 },
      { weight: 135, reps: 12 },
    ]);
    expect(best?.training1RM).toBeCloseTo(245 / 0.93, 8);
  });

  it("converts pounds to Hevy kilograms", () => {
    expect(toHevyKg(210, "lb")).toBeCloseTo(95.25, 2);
    expect(toHevyKg(100, "kg")).toBe(100);
  });
});
