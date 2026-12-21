import { NextResponse } from "next/server";
import { startCycle } from "@/lib/cycle-service";
import { getActiveCycle } from "@/lib/db";
import { generatePlan, type CycleConfig, type Lift } from "@/lib/engine";
import { getCurrentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const previous = getActiveCycle(user.id);
  if (!previous) return NextResponse.json({ error: "No cycle" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as {
    lifts?: Lift[];
    config?: CycleConfig;
  };
  const lifts = (body.lifts ?? previous.plan.lifts).map((lift) => ({
    ...lift,
    training1RM: previous.suggested1RMs?.[lift.id] ?? lift.training1RM,
  }));
  const config = body.config ?? previous.plan.config;
  const plan = {
    ...generatePlan(config, lifts),
    routineLayout: previous.plan.routineLayout,
  };
  try {
    const cycle = await startCycle({
      user,
      plan,
      routineId: previous.routineId,
      baseRoutine: previous.baseRoutine,
    });
    return NextResponse.json({ cycle });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not start next cycle" },
      { status: 502 },
    );
  }
}
