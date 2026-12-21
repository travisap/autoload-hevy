import { NextResponse } from "next/server";
import { advanceCycle } from "@/lib/cycle-service";
import { getCurrentUser } from "@/lib/session";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const cycle = await advanceCycle(user);
    return NextResponse.json({ cycle });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not advance" },
      { status: 400 },
    );
  }
}
