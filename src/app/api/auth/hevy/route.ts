import { NextResponse } from "next/server";
import { saveOauthState } from "@/lib/db";
import { authorizeUrl } from "@/lib/hevy/oauth";
import { getRequestOrigin, hevyRedirectUri, oauthConfigured } from "@/lib/origin";

export async function GET(request: Request) {
  if (!oauthConfigured()) {
    return NextResponse.redirect(new URL("/setup?missing=oauth", request.url));
  }
  const origin = getRequestOrigin(request);
  const state = crypto.randomUUID();
  saveOauthState(state);
  const url = authorizeUrl({
    clientId: process.env.HEVY_CLIENT_ID!,
    redirectUri: hevyRedirectUri(origin),
    state,
  });
  return NextResponse.redirect(url);
}
