import { NextResponse } from "next/server";
import { consumeOauthState, createSession, updateUserUnit, upsertUser } from "@/lib/db";
import { getUserInfo } from "@/lib/hevy/client";
import { exchangeCode } from "@/lib/hevy/oauth";
import { getRequestOrigin, hevyRedirectUri, oauthConfigured } from "@/lib/origin";
import { sessionCookie } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getRequestOrigin(request);
  if (!oauthConfigured()) {
    return NextResponse.redirect(`${origin}/setup?missing=oauth`);
  }
  if (url.searchParams.get("error") === "access_denied") {
    return NextResponse.redirect(`${origin}/?error=denied`);
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || !consumeOauthState(state)) {
    return NextResponse.redirect(`${origin}/?error=oauth`);
  }

  try {
    const tokens = await exchangeCode({
      code,
      clientId: process.env.HEVY_CLIENT_ID!,
      clientSecret: process.env.HEVY_CLIENT_SECRET!,
      redirectUri: hevyRedirectUri(origin),
    });
    if (!tokens.user_id) {
      throw new Error("Token response missing user_id");
    }
    const user = upsertUser({
      hevyUserId: tokens.user_id,
      username: tokens.username,
      profilePic: tokens.profile_pic,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
    });
    try {
      const info = await getUserInfo(user);
      if (info.data.weight_unit === "kg" || info.data.weight_unit === "lbs") {
        updateUserUnit(user.id, info.data.weight_unit === "kg" ? "kg" : "lb");
      }
    } catch {
      // Profile is optional; default unit stays lb.
    }
    const sessionId = createSession(user.id);
    const response = NextResponse.redirect(`${origin}/app`);
    const cookie = sessionCookie(sessionId);
    response.cookies.set(cookie);
    return response;
  } catch {
    return NextResponse.redirect(`${origin}/?error=token`);
  }
}
