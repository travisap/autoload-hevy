import { cookies } from "next/headers";
import { getSessionUser, type StoredUser } from "./db";

export const SESSION_COOKIE = "autoload_session";

export async function getCurrentUser(): Promise<StoredUser | null> {
  const jar = await cookies();
  return getSessionUser(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookie(sessionId: string) {
  return {
    name: SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}
