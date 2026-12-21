import { NextResponse } from "next/server";
import { startCycle } from "@/lib/cycle-service";
import { getActiveCycle, saveCycle } from "@/lib/db";
import type { MesocyclePlan } from "@/lib/engine";
import { getRoutine } from "@/lib/hevy/client";
import { hevyRoutineToDraft } from "@/lib/hevy/sync";
import type { RoutineDraft } from "@/lib/routine";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ cycle: getActiveCycle(user.id) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    plan: MesocyclePlan;
    routineId?: string | null;
    routineLayout?: MesocyclePlan["routineLayout"];
  };
  if (!body.plan?.weeks?.length || !body.plan.lifts?.length) {
    return NextResponse.json({ error: "Plan is required" }, { status: 400 });
  }

  let baseRoutine: RoutineDraft | null = null;
  if (body.routineId) {
    const routine = await getRoutine(user, body.routineId);
    baseRoutine = hevyRoutineToDraft(routine);
  }

  const plan = {
    ...body.plan,
    routineLayout: body.routineLayout ?? body.plan.routineLayout,
  };

  try {
    const cycle = await startCycle({
      user,
      plan,
      routineId: body.routineId,
      baseRoutine,
    });
    return NextResponse.json({ cycle });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not sync routine" },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cycle = getActiveCycle(user.id);
  if (!cycle) return NextResponse.json({ error: "No cycle" }, { status: 404 });
  const body = (await request.json()) as { plan: MesocyclePlan };
  const next = { ...cycle, plan: body.plan };
  saveCycle(next);
  return NextResponse.json({ cycle: next });
}
