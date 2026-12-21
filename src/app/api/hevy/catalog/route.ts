import { NextResponse } from "next/server";
import { catalogForUser } from "@/lib/hevy/sync";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const catalog = await catalogForUser(user);
    return NextResponse.json(catalog);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load Hevy data" },
      { status: 502 },
    );
  }
}
