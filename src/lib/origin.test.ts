import { afterEach, describe, expect, it } from "vitest";
import { getRequestOrigin, hevyRedirectUri, hevyWebhookUrl } from "./origin";

const ORIGINAL_PUBLIC = process.env.NEXT_PUBLIC_APP_URL;
const ORIGINAL_ORIGIN = process.env.APP_ORIGIN;

afterEach(() => {
  if (ORIGINAL_PUBLIC === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
  else process.env.NEXT_PUBLIC_APP_URL = ORIGINAL_PUBLIC;
  if (ORIGINAL_ORIGIN === undefined) delete process.env.APP_ORIGIN;
  else process.env.APP_ORIGIN = ORIGINAL_ORIGIN;
});

describe("request origin", () => {
  it("prefers NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://autoload.up.railway.app/";
    const request = new Request("http://127.0.0.1:3000/api/setup");
    expect(getRequestOrigin(request)).toBe("https://autoload.up.railway.app");
  });

  it("uses forwarded proto and host behind a reverse proxy", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.APP_ORIGIN;
    const request = new Request("http://127.0.0.1:3000/api/setup", {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "autoload.up.railway.app",
      },
    });
    const origin = getRequestOrigin(request);
    expect(hevyRedirectUri(origin)).toBe(
      "https://autoload.up.railway.app/api/auth/hevy/callback",
    );
    expect(hevyWebhookUrl(origin)).toBe(
      "https://autoload.up.railway.app/api/webhooks/hevy",
    );
  });
});
