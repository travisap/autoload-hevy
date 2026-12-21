import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyHevySignature(
  rawBody: string,
  signatureHeader: string | null,
  clientSecret: string,
): boolean {
  if (!signatureHeader || !clientSecret) return false;
  const expected =
    "sha256=" + createHmac("sha256", clientSecret).update(rawBody).digest("hex");
  const received = signatureHeader.trim();
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export interface HevyWebhookPayload {
  type: string;
  workoutId: string;
  userId: string;
}

export function parseWebhookPayload(rawBody: string): HevyWebhookPayload | null {
  try {
    const data = JSON.parse(rawBody) as Partial<HevyWebhookPayload>;
    if (!data.workoutId || !data.userId || !data.type) return null;
    return {
      type: data.type,
      workoutId: data.workoutId,
      userId: data.userId,
    };
  } catch {
    return null;
  }
}
