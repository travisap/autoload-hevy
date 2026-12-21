import { NextResponse } from "next/server";
import { getActiveCycle } from "@/lib/db";
import { oauthConfigured } from "@/lib/origin";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, oauthConfigured: oauthConfigured() });
  }
  const cycle = getActiveCycle(user.id);
  return NextResponse.json({
    oauthConfigured: oauthConfigured(),
    user: {
      id: user.id,
      username: user.username,
      profilePic: user.profilePic,
      weightUnit: user.weightUnit,
    },
    cycle,
  });
}
