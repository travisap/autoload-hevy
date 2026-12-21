export const HEVY_AUTHORIZE_URL = "https://hevy.com/oauth/authorize";
export const HEVY_TOKEN_URL = "https://hevy.com/api/token";
export const HEVY_SCOPES = [
  "read-workout",
  "read-routine",
  "modify-routine",
  "read-exercise",
  "read-body-measurement",
  "read-profile",
].join(" ");

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  user_id?: string;
  username?: string;
  profile_pic?: string | null;
}

export function authorizeUrl(options: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const url = new URL(HEVY_AUTHORIZE_URL);
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("redirect_uri", options.redirectUri);
  url.searchParams.set("state", options.state);
  url.searchParams.set("scope", HEVY_SCOPES);
  url.searchParams.set("response_type", "code");
  return url.toString();
}

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch(HEVY_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Hevy token exchange failed (${response.status}): ${text}`);
  }
  return (await response.json()) as TokenResponse;
}

export async function exchangeCode(options: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<TokenResponse> {
  return tokenRequest({
    grant_type: "authorization_code",
    code: options.code,
    client_id: options.clientId,
    client_secret: options.clientSecret,
    redirect_uri: options.redirectUri,
  });
}

export async function refreshAccessToken(options: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<TokenResponse> {
  return tokenRequest({
    grant_type: "refresh_token",
    refresh_token: options.refreshToken,
    client_id: options.clientId,
    client_secret: options.clientSecret,
  });
}
