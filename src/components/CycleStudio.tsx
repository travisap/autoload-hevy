"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "./BrandMark";
import { LiftPicker, type PickerLift } from "./LiftPicker";
import { PrilepinBadge } from "./PrilepinBadge";
import { RoutineCard } from "./RoutineCard";
import { RoutinePlanner, type CatalogTemplateOption } from "./RoutinePlanner";
import {
  StepNav,
  nextSetupStep,
  previousSetupStep,
  type StudioStep,
} from "./StepNav";
import {
  DEFAULT_CUSTOM_CONFIG,
  DEFAULT_ROUNDING_KG,
  DEFAULT_ROUNDING_LB,
  PEAK_13_CONFIG,
  applyPrilepinRecommendation,
  bestTraining1RM,
  formatPct,
  formatWeight,
  generatePlan,
  updateWeekPlan,
  type CycleConfig,
  type DeloadPlacement,
  type Lift,
  type MesocyclePlan,
  type RoundingMode,
  type WeightUnit,
} from "@/lib/engine";
import {
  DEFAULT_DEMO_LIFT_IDS,
  DEMO_HISTORY,
  DEMO_LIFTS,
  DEMO_TEMPLATES,
} from "@/lib/demo-data";
import { CURATED_LIFTS, DEFAULT_SELECTED_LIFT_IDS } from "@/lib/lifts/catalog";
import { buildRollingRoutine, type RoutineDraft } from "@/lib/routine";
import {
  defaultCombinedLayout,
  groupAccessories,
  normalizeLayout,
  type RoutineLayout,
} from "@/lib/routines/grouping";

type Step = StudioStep;

interface StudioProps {
  mode: "demo" | "live";
}

interface CatalogLift extends PickerLift, Lift {
  selected?: boolean;
}

const STORAGE_KEY = "autoload-demo-v2";

export function CycleStudio({ mode }: StudioProps) {
  const [step, setStep] = useState<Step>("lifts");
  const [lifts, setLifts] = useState<CatalogLift[]>([]);
  const [selected, setSelected] = useState<string[]>(DEFAULT_DEMO_LIFT_IDS);
  const [query, setQuery] = useState("");
  const [config, setConfig] = useState<CycleConfig>({
    ...PEAK_13_CONFIG,
    rounding: DEFAULT_ROUNDING_LB,
  });
  const [plan, setPlan] = useState<MesocyclePlan | null>(null);
  const [layout, setLayout] = useState<RoutineLayout>(
    defaultCombinedLayout(DEFAULT_DEMO_LIFT_IDS),
  );
  const [currentWeek, setCurrentWeek] = useState(1);
  const [completed, setCompleted] = useState<number[]>([]);
  const [routinesPreview, setRoutinesPreview] = useState<RoutineDraft[]>([]);
  const [templates, setTemplates] = useState<CatalogTemplateOption[]>(
    DEMO_TEMPLATES.map((item) => ({ id: item.id, title: item.title })),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<Record<string, number>>({});
  const [unit, setUnit] = useState<WeightUnit>("lb");

  useEffect(() => {
    if (mode === "demo") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as {
            step: Step;
            selected: string[];
            lifts: CatalogLift[];
            config: CycleConfig;
            plan: MesocyclePlan | null;
            layout: RoutineLayout;
            currentWeek: number;
            completed: number[];
            suggested: Record<string, number>;
          };
          setStep(parsed.step);
          setSelected(parsed.selected);
          setLifts(parsed.lifts);
          setConfig(parsed.config);
          setPlan(parsed.plan);
          setLayout(parsed.layout ?? defaultCombinedLayout(parsed.selected));
          setCurrentWeek(parsed.currentWeek);
          setCompleted(parsed.completed);
          setSuggested(parsed.suggested ?? {});
          return;
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
      setLifts(prefillDemoLifts(true));
      return;
    }

    setBusy(true);
    Promise.all([fetch("/api/me").then((r) => r.json()), fetch("/api/hevy/catalog").then((r) => r.json())])
      .then(([me, catalog]) => {
        if (!me.user) {
          window.location.href = "/";
          return;
        }
        const nextUnit: WeightUnit = me.user.weightUnit === "kg" ? "kg" : "lb";
        setUnit(nextUnit);
        setConfig((prev) => ({
          ...prev,
          rounding: nextUnit === "kg" ? DEFAULT_ROUNDING_KG : DEFAULT_ROUNDING_LB,
        }));
        if (catalog.error) throw new Error(catalog.error);
        setTemplates(catalog.templates ?? []);
        const catalogLifts: CatalogLift[] = (catalog.lifts ?? []).map((lift: CatalogLift) => ({
          ...lift,
          group: lift.group ?? CURATED_LIFTS.find((item) => item.id === lift.id)?.group ?? "secondary",
          training1RM: lift.training1RM || 0,
        }));
        setLifts(catalogLifts);
        const defaults = DEFAULT_SELECTED_LIFT_IDS.filter((id) =>
          catalogLifts.some((lift) => lift.id === id && !lift.unmatched),
        );
        setSelected(defaults.length > 0 ? defaults : catalogLifts.filter((lift) => !lift.unmatched).slice(0, 1).map((lift) => lift.id));
        setLayout(defaultCombinedLayout(defaults.length > 0 ? defaults : []));
        if (me.cycle?.plan) {
          setPlan(me.cycle.plan);
          setLayout(
            me.cycle.plan.routineLayout ??
              defaultCombinedLayout(me.cycle.plan.lifts.map((lift: Lift) => lift.id)),
          );
          setCurrentWeek(me.cycle.currentWeek);
          setCompleted(me.cycle.completedWeeks ?? []);
          setSuggested(me.cycle.suggested1RMs ?? {});
          setStep(me.cycle.status === "complete" ? "complete" : "active");
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }, [mode]);

  useEffect(() => {
    setLayout((prev) => normalizeLayout(prev, selected, lifts));
  }, [selected, lifts]);

  useEffect(() => {
    if (mode !== "demo" || lifts.length === 0) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        step,
        selected,
        lifts,
        config,
        plan,
        layout,
        currentWeek,
        completed,
        suggested,
      }),
    );
  }, [mode, step, selected, lifts, config, plan, layout, currentWeek, completed, suggested]);

  const chosenLifts = useMemo(
    () =>
      lifts.filter(
        (lift) =>
          selected.includes(lift.id) &&
          lift.training1RM > 0 &&
          (mode === "demo" || Boolean(lift.exerciseTemplateId)),
      ),
    [lifts, selected, mode],
  );

  const week = plan?.weeks.find((item) => item.week === currentWeek) ?? plan?.weeks[0];

  useEffect(() => {
    if (!plan || !week) return;
    const nextLayout = normalizeLayout(
      plan.routineLayout ?? layout,
      plan.lifts.map((lift) => lift.id),
      plan.lifts,
    );
    setRoutinesPreview(
      nextLayout.groups.map((group) => {
        const mainTemplateIds = plan.lifts
          .filter((lift) => group.liftIds.includes(lift.id))
          .map((lift) => lift.exerciseTemplateId)
          .filter((id): id is string => Boolean(id));
        return buildRollingRoutine({
          plan,
          week,
          unit: plan.config.rounding.unit,
          cycleName: group.name || "AutoLoad",
          title: group.name || "AutoLoad",
          liftIds: group.liftIds,
          accessories: groupAccessories(group, templates, mainTemplateIds),
        });
      }),
    );
  }, [plan, week, layout, templates]);

  function prefillDemoLifts(fromHistory: boolean): CatalogLift[] {
    return DEMO_LIFTS.map((lift) => {
      const best = bestTraining1RM(DEMO_HISTORY[lift.id] ?? []);
      const historyNote = best
        ? `Matched ${lift.matchedTitle} · History estimate ${best.training1RM.toFixed(0)} lb from ${best.weight} × ${best.reps}`
        : `Matched ${lift.matchedTitle} · No recent 1–10 rep sets`;
      if (fromHistory && best) {
        return {
          ...lift,
          training1RM: Math.round(best.training1RM),
          source: "history",
          historyNote,
        };
      }
      return {
        ...lift,
        historyNote: `${historyNote} · peak Training 1RM ${lift.training1RM} lb`,
      };
    });
  }

  function rebuild(nextConfig = config, nextLifts = chosenLifts, nextLayout = layout) {
    const normalized = normalizeLayout(
      nextLayout,
      nextLifts.map((lift) => lift.id),
      nextLifts,
    );
    const next = {
      ...generatePlan(nextConfig, nextLifts),
      routineLayout: normalized,
    };
    setLayout(normalized);
    setPlan(next);
    return next;
  }

  const unlocked = useMemo(() => {
    const steps: Step[] = ["lifts"];
    if (chosenLifts.length > 0) steps.push("cycle", "routines");
    if (plan || chosenLifts.length > 0) steps.push("preview");
    if (step === "active" || step === "complete" || completed.length > 0) {
      steps.push("active");
    }
    if (step === "complete") steps.push("complete");
    return steps;
  }, [chosenLifts.length, plan, step, completed.length]);

  function goTo(next: Step) {
    if (next === "preview" || next === "routines" || next === "cycle") {
      if (chosenLifts.length === 0) return;
      if (next === "preview") rebuild();
    }
    if (next === "active" && step !== "active" && step !== "complete") return;
    setStep(next);
  }

  async function startCycle() {
    const nextPlan = plan ?? rebuild();
    if (!nextPlan) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "live") {
        const res = await fetch("/api/cycles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan: nextPlan, routineLayout: nextPlan.routineLayout }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not start cycle");
        setPlan(data.cycle.plan);
        setLayout(data.cycle.plan.routineLayout ?? layout);
        setCurrentWeek(data.cycle.currentWeek);
        setCompleted([]);
      } else {
        setCurrentWeek(1);
        setCompleted([]);
      }
      setStep("active");
      setFlash("Rolling routine is loaded with Week 1 targets.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start cycle");
    } finally {
      setBusy(false);
    }
  }

  async function advance(simulate: boolean) {
    if (!plan || !week) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "live") {
        const res = await fetch("/api/cycles/advance", { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not advance");
        setPlan(data.cycle.plan);
        setCurrentWeek(data.cycle.currentWeek);
        setCompleted(data.cycle.completedWeeks);
        setSuggested(data.cycle.suggested1RMs ?? {});
        if (data.cycle.status === "complete") setStep("complete");
        setFlash(
          data.cycle.status === "complete"
            ? "Cycle complete. Review suggested Training 1RMs."
            : `Week ${data.cycle.currentWeek} is now on the rolling routine.`,
        );
      } else {
        const nextCompleted = Array.from(new Set([...completed, currentWeek]));
        setCompleted(nextCompleted);
        const nextSuggested: Record<string, number> = {};
        for (const lift of plan.lifts) {
          const top = week.weights[lift.id];
          nextSuggested[lift.id] =
            week.test && typeof top === "number"
              ? Math.round(top * 1.02)
              : lift.training1RM;
        }
        setSuggested(nextSuggested);
        if (currentWeek >= plan.weeks.length) {
          setStep("complete");
          setFlash("Cycle complete. Launch the next block in one tap.");
        } else {
          setCurrentWeek(currentWeek + 1);
          setFlash(
            simulate
              ? `Workout saved. Rolling routine advanced to Week ${currentWeek + 1}.`
              : `Advanced to Week ${currentWeek + 1}.`,
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not advance");
    } finally {
      setBusy(false);
    }
  }

  async function launchNext() {
    if (!plan) return;
    const nextLifts = plan.lifts.map((lift) => ({
      ...lift,
      training1RM: suggested[lift.id] ?? lift.training1RM,
    }));
    const nextPlan = {
      ...generatePlan(plan.config, nextLifts),
      routineLayout: plan.routineLayout ?? layout,
    };
    setLifts((prev) =>
      prev.map((lift) => {
        const updated = nextLifts.find((item) => item.id === lift.id);
        return updated ? { ...lift, training1RM: updated.training1RM } : lift;
      }),
    );
    setPlan(nextPlan);
    setCurrentWeek(1);
    setCompleted([]);
    if (mode === "live") {
      setBusy(true);
      try {
        const res = await fetch("/api/cycles/next", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lifts: nextLifts, config: plan.config }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not launch next cycle");
        setPlan(data.cycle.plan);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not launch next cycle");
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    setStep("active");
    setFlash("Next block started with updated Training 1RMs.");
  }

  function resetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setLifts(prefillDemoLifts(true));
    setSelected(DEFAULT_DEMO_LIFT_IDS);
    setLayout(defaultCombinedLayout(DEFAULT_DEMO_LIFT_IDS));
    setConfig({ ...PEAK_13_CONFIG });
    setPlan(null);
    setQuery("");
    setCurrentWeek(1);
    setCompleted([]);
    setSuggested({});
    setStep("lifts");
    setFlash(null);
  }

  const backStep = previousSetupStep(step);
  const forwardStep = nextSetupStep(step);
  const setupActive = step === "lifts" || step === "cycle" || step === "routines" || step === "preview";

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-40 pt-5">
      <header className="mb-5 flex items-center justify-between gap-3">
        <Link href="/" aria-label="AutoLoad home">
          <BrandMark />
        </Link>
        <div className="flex items-center gap-2">
          <span className="chip bg-[var(--bg-soft)] text-[var(--muted)]">
            {mode === "demo" ? "Interactive demo" : "Hevy connected"}
          </span>
          {mode === "demo" ? (
            <button className="btn btn-ghost min-h-10 px-3 text-sm" onClick={resetDemo}>
              Reset
            </button>
          ) : null}
        </div>
      </header>

      <StepNav step={step} unlocked={unlocked} onSelect={goTo} />

      {error ? (
        <div className="mb-4 rounded-2xl bg-[rgba(255,107,122,0.12)] px-4 py-3 text-sm text-[var(--rose)]">
          {error}
        </div>
      ) : null}
      {flash ? (
        <div className="mb-4 rounded-2xl bg-[rgba(59,130,246,0.14)] px-4 py-3 text-sm text-[var(--sky)]">
          {flash}
        </div>
      ) : null}

      {busy && lifts.length === 0 ? (
        <p className="text-[var(--muted)]">Loading lifts…</p>
      ) : null}

      {step === "lifts" ? (
        <section className="space-y-4">
          <div>
            <h1 className="display text-4xl">Pick the lifts to periodize</h1>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Training 1RM is prefilled from your best recent working set using the Rep
              Max chart backwards. Override any number before you generate the block.
            </p>
          </div>
          {mode === "demo" ? (
            <button
              className="btn btn-soft w-full sm:w-auto"
              onClick={() => setLifts(prefillDemoLifts(false))}
            >
              Use demo peak Training 1RMs
            </button>
          ) : null}
          <LiftPicker
            lifts={lifts}
            selected={selected}
            unit={unit}
            query={query}
            onQuery={setQuery}
            onToggle={(id) =>
              setSelected((prev) =>
                prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
              )
            }
            onTraining1RM={(id, value) =>
              setLifts((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? { ...item, training1RM: value, source: "manual" }
                    : item,
                ),
              )
            }
          />
        </section>
      ) : null}

      {step === "cycle" ? (
        <section className="space-y-4">
          <h1 className="display text-4xl">Build the training block</h1>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={config.preset === "peak13"}
              className={`card p-4 text-left ${config.preset === "peak13" ? "border-[var(--blue)] ring-2 ring-[var(--blue)]" : ""}`}
              onClick={() => {
                setConfig({
                  ...PEAK_13_CONFIG,
                  rounding: config.rounding,
                });
                if (mode === "demo") setLifts(prefillDemoLifts(false));
              }}
            >
              <p className="display text-2xl">13-Week Phased Strength Peak</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Relative Intensity 82% → 97%, deloads on weeks 4, 8, and 12, then a 1RM test.
              </p>
            </button>
            <button
              type="button"
              aria-pressed={config.preset === "custom"}
              className={`card p-4 text-left ${config.preset === "custom" ? "border-[var(--blue)] ring-2 ring-[var(--blue)]" : ""}`}
              onClick={() =>
                setConfig({
                  ...DEFAULT_CUSTOM_CONFIG,
                  rounding: config.rounding,
                })
              }
            >
              <p className="display text-2xl">Custom Phased Block</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                4–8 week Strength Maintenance or a longer ramp. Default RI 80% → 92%, optional deload and 1RM test.
              </p>
            </button>
          </div>

          {config.preset === "custom" ? (
            <div className="card grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Weeks">
                <select
                  className="field"
                  value={config.weeks}
                  onChange={(e) => setConfig({ ...config, weeks: Number(e.target.value) })}
                >
                  {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => (
                    <option key={n} value={n}>
                      {n} weeks
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Deload">
                <select
                  className="field"
                  value={config.deload}
                  onChange={(e) =>
                    setConfig({ ...config, deload: e.target.value as DeloadPlacement })
                  }
                >
                  <option value="every4">Every 4th week</option>
                  <option value="end">Final week</option>
                  <option value="none">None</option>
                </select>
              </Field>
              <Field label={`Start RI ${Math.round(config.startRI * 100)}%`}>
                <input
                  className="w-full"
                  type="range"
                  min={70}
                  max={90}
                  value={Math.round(config.startRI * 100)}
                  onChange={(e) =>
                    setConfig({ ...config, startRI: Number(e.target.value) / 100 })
                  }
                />
              </Field>
              <Field label={`End RI ${Math.round(config.endRI * 100)}%`}>
                <input
                  className="w-full"
                  type="range"
                  min={80}
                  max={100}
                  value={Math.round(config.endRI * 100)}
                  onChange={(e) =>
                    setConfig({ ...config, endRI: Number(e.target.value) / 100 })
                  }
                />
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={config.includeTestWeek}
                  onChange={(e) =>
                    setConfig({ ...config, includeTestWeek: e.target.checked })
                  }
                />
                End with a 1RM test week
              </label>
            </div>
          ) : null}

          <div className="card grid gap-3 p-4 sm:grid-cols-3">
            <Field label="Unit">
              <select
                className="field"
                value={config.rounding.unit}
                onChange={(e) => {
                  const nextUnit = e.target.value as WeightUnit;
                  setUnit(nextUnit);
                  setConfig({
                    ...config,
                    rounding: {
                      unit: nextUnit,
                      increment: nextUnit === "lb" ? 5 : 2.5,
                      mode: config.rounding.mode,
                    },
                  });
                }}
              >
                <option value="lb">Pounds</option>
                <option value="kg">Kilograms</option>
              </select>
            </Field>
            <Field label="Increment">
              <input
                className="field"
                type="number"
                step="0.5"
                value={config.rounding.increment}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    rounding: { ...config.rounding, increment: Number(e.target.value) },
                  })
                }
              />
            </Field>
            <Field label="Rounding">
              <select
                className="field"
                value={config.rounding.mode}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    rounding: {
                      ...config.rounding,
                      mode: e.target.value as RoundingMode,
                    },
                  })
                }
              >
                <option value="up">Round up</option>
                <option value="nearest">Nearest</option>
              </select>
            </Field>
          </div>
        </section>
      ) : null}

      {step === "routines" ? (
        <section className="space-y-4">
          <h1 className="display text-4xl">Group lifts into routines</h1>
          <p className="text-sm leading-6 text-[var(--muted)]">
            Keep one combined AutoLoad routine, or split lifts across workout days.
            Accessories are optional and stay off unless you add them.
          </p>
          <RoutinePlanner
            lifts={chosenLifts}
            layout={normalizeLayout(
              layout,
              chosenLifts.map((lift) => lift.id),
              chosenLifts,
            )}
            templates={templates}
            onChange={setLayout}
          />
        </section>
      ) : null}

      {step === "preview" && plan ? (
        <section className="space-y-4">
          <h1 className="display text-4xl">Week-by-week grid</h1>
          <p className="text-sm text-[var(--muted)]">
            Edit sets, reps, or RI. Weights and Prilepin zones recompute instantly.
          </p>
          {routinesPreview.map((routine) => (
            <RoutineCard
              key={`preview-${routine.title}-${routine.exercises.map((item) => item.exercise_template_id).join("-")}`}
              routine={routine}
              unit={plan.config.rounding.unit}
            />
          ))}
          <div className="space-y-3">
            {plan.weeks.map((item) => (
              <div key={item.week} className="card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="display text-2xl">
                      Week {item.week}
                      {item.deload ? " · Deload" : ""}
                      {item.test ? " · 1RM Test" : ""}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {formatPct(item.pct1RM)} of 1RM · Rep Max {formatPct(item.repMaxPct, 0)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.deload ? (
                      <span className="chip bg-[rgba(251,191,36,0.16)] text-[var(--amber)]">
                        Deload
                      </span>
                    ) : null}
                    <PrilepinBadge assessment={item.prilepin} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Sets">
                    <input
                      className="field"
                      type="number"
                      value={item.sets ?? 1}
                      onChange={(e) =>
                        setPlan(updateWeekPlan(plan, item.week, { sets: Number(e.target.value) }))
                      }
                    />
                  </Field>
                  <Field label="Reps">
                    <input
                      className="field"
                      type="number"
                      min={1}
                      max={10}
                      value={item.reps}
                      onChange={(e) =>
                        setPlan(updateWeekPlan(plan, item.week, { reps: Number(e.target.value) }))
                      }
                    />
                  </Field>
                  <Field label="RI %">
                    <input
                      className="field"
                      type="number"
                      value={Math.round(item.relativeIntensity * 100)}
                      onChange={(e) =>
                        setPlan(
                          updateWeekPlan(plan, item.week, {
                            relativeIntensity: Number(e.target.value) / 100,
                          }),
                        )
                      }
                    />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {plan.lifts.map((lift) => (
                    <span key={lift.id} className="rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-sm">
                      {lift.name}{" "}
                      <strong>
                        {item.weights[lift.id] != null
                          ? formatWeight(item.weights[lift.id] as number, plan.config.rounding.unit)
                          : "—"}
                      </strong>
                    </span>
                  ))}
                </div>
                {!item.test ? (
                  <button
                    className="btn btn-ghost mt-3 min-h-11 px-4 text-sm text-[var(--sky)]"
                    onClick={() => setPlan(applyPrilepinRecommendation(plan, item.week))}
                  >
                    Use Prilepin {item.prilepin.recommendedSets}×{item.prilepin.recommendedReps}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {step === "active" && plan && week ? (
        <section className="space-y-4">
          <div className="card p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
              This week in the gym
            </p>
            <h1 className="display tabular mt-1 text-5xl">
              Week {week.week}
              <span className="text-[var(--muted)]"> / {plan.weeks.length}</span>
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {week.sets}×{week.reps} · RI {formatPct(week.relativeIntensity, 0)} ·{" "}
              {formatPct(week.pct1RM)} of 1RM
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {week.deload ? (
                <span className="chip bg-[rgba(251,191,36,0.16)] text-[var(--amber)]">
                  Deload
                </span>
              ) : null}
              <PrilepinBadge assessment={week.prilepin} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {plan.lifts.map((lift) => (
              <div key={lift.id} className="card p-4">
                <p className="text-sm text-[var(--muted)]">{lift.name}</p>
                <p className="display tabular mt-1 text-4xl">
                  {week.weights[lift.id] != null
                    ? formatWeight(week.weights[lift.id] as number, plan.config.rounding.unit)
                    : "TEST"}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {week.sets}×{week.reps} · 1RM {lift.training1RM}
                </p>
              </div>
            ))}
          </div>
          {routinesPreview.map((routine) => (
            <RoutineCard
              key={routine.title + routine.exercises.map((item) => item.exercise_template_id).join("-")}
              routine={routine}
              unit={plan.config.rounding.unit}
              liveLabel={mode === "demo" ? "Simulated Hevy routine" : "Live rolling routine"}
            />
          ))}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {plan.weeks.map((item) => (
              <span
                key={item.week}
                className={`chip ${
                  item.week === currentWeek
                    ? "bg-[var(--blue)] text-[var(--blue-ink)]"
                    : completed.includes(item.week)
                      ? "bg-[rgba(59,130,246,0.16)] text-[var(--sky)]"
                      : "bg-[var(--bg-soft)] text-[var(--muted)]"
                }`}
              >
                W{item.week}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {step === "complete" && plan ? (
        <section className="space-y-4">
          <h1 className="display text-4xl">Block complete</h1>
          <p className="text-sm leading-6 text-[var(--muted)]">
            Suggested Training 1RMs come from completed test or top sets. Launch the next
            block without rebuilding the plan by hand.
          </p>
          <div className="grid gap-3">
            {plan.lifts.map((lift) => (
              <div key={lift.id} className="card flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold">{lift.name}</p>
                  <p className="text-xs text-[var(--muted)]">Was {lift.training1RM}</p>
                </div>
                <input
                  className="field w-28 text-right"
                  type="number"
                  value={suggested[lift.id] ?? lift.training1RM}
                  onChange={(e) =>
                    setSuggested((prev) => ({
                      ...prev,
                      [lift.id]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="safe-bottom fixed inset-x-0 bottom-0 border-t border-[var(--line)] bg-[rgba(11,15,23,0.92)] px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          {setupActive ? (
            <button
              className="btn btn-ghost min-w-14 px-4"
              disabled={!backStep}
              onClick={() => backStep && goTo(backStep)}
              aria-label="Back"
            >
              ←
            </button>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
            {step === "lifts" ? (
              <button
                className="btn btn-primary flex-1"
                disabled={chosenLifts.length === 0}
                onClick={() => goTo("cycle")}
              >
                Continue
              </button>
            ) : null}
            {step === "cycle" ? (
              <button
                className="btn btn-primary flex-1"
                onClick={() => {
                  rebuild();
                  setStep("routines");
                }}
              >
                Choose routines
              </button>
            ) : null}
            {step === "routines" ? (
              <button
                className="btn btn-primary flex-1"
                onClick={() => {
                  rebuild();
                  setStep("preview");
                }}
              >
                Preview grid
              </button>
            ) : null}
            {step === "preview" ? (
              <button className="btn btn-primary flex-1" disabled={busy} onClick={startCycle}>
                Start rolling routine
              </button>
            ) : null}
            {step === "active" ? (
              <>
                {mode === "demo" ? (
                  <button
                    className="btn btn-primary flex-[1.4]"
                    disabled={busy}
                    onClick={() => advance(true)}
                  >
                    Simulate Completed Workout
                  </button>
                ) : null}
                <button
                  className="btn btn-soft flex-1"
                  disabled={busy}
                  onClick={() => advance(false)}
                >
                  Advance / Sync Next Week
                </button>
              </>
            ) : null}
            {step === "complete" ? (
              <button className="btn btn-primary flex-1" disabled={busy} onClick={launchNext}>
                Launch next block
              </button>
            ) : null}
          </div>
          {setupActive ? (
            <button
              className="btn btn-ghost min-w-14 px-4"
              disabled={!forwardStep || chosenLifts.length === 0}
              onClick={() => {
                if (!forwardStep) return;
                if (forwardStep === "preview" || step === "cycle" || step === "routines") rebuild();
                goTo(forwardStep);
              }}
              aria-label="Next"
            >
              →
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}
