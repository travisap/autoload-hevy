import { NextResponse } from "next/server";
import {
  getRequestOrigin,
  hevyRedirectUri,
  hevyWebhookUrl,
  oauthConfigured,
} from "@/lib/origin";

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  return NextResponse.json({
    origin,
    oauthConfigured: oauthConfigured(),
    redirectUri: hevyRedirectUri(origin),
    webhookUrl: hevyWebhookUrl(origin),
    scopes: [
      "read-workout",
      "read-routine",
      "modify-routine",
      "read-exercise",
      "read-body-measurement",
      "read-profile",
    ],
  });
}
