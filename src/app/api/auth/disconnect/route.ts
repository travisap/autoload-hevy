import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteUserData } from "@/lib/db";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/session";

export async function POST() {
  const user = await getCurrentUser();
  if (user) deleteUserData(user.id);
  const jar = await cookies();
  const sessionId = jar.get(SESSION_COOKIE)?.value;
  const response = NextResponse.json({ ok: true, disconnected: Boolean(user || sessionId) });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    path: "/",
    maxAge: 0,
  });
  return response;
}
