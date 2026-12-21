export function getRequestOrigin(request: Request): string {
  const configured = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_ORIGIN ||
    ""
  ).replace(/\/$/, "");
  if (configured) return configured;

  const url = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const proto = (forwardedProto ?? url.protocol.replace(":", "")).split(",")[0].trim();
  const host = (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    url.host
  )
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

export function hevyRedirectUri(origin: string): string {
  return `${origin}/api/auth/hevy/callback`;
}

export function hevyWebhookUrl(origin: string): string {
  return `${origin}/api/webhooks/hevy`;
}

export function oauthConfigured(): boolean {
  return Boolean(process.env.HEVY_CLIENT_ID && process.env.HEVY_CLIENT_SECRET);
}
