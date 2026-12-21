import { NextResponse } from "next/server";
import { handleWorkoutCreated } from "@/lib/cycle-service";
import { markWebhookProcessed, rememberWebhook } from "@/lib/db";
import { parseWebhookPayload, verifyHevySignature } from "@/lib/hevy/webhook";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.HEVY_CLIENT_SECRET;
  const rawBody = await request.text();
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured" }, { status: 503 });
  }
  const signature = request.headers.get("hevy-signature");
  if (!verifyHevySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = parseWebhookPayload(rawBody);
  if (!payload) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (payload.type !== "workout.created") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const firstDelivery = rememberWebhook(payload.workoutId, payload.userId);
  if (!firstDelivery) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const result = await handleWorkoutCreated(payload.userId, payload.workoutId);
    markWebhookProcessed(
      payload.workoutId,
      result.ignored ? `ignored:${result.reason}` : "advanced",
    );
    return NextResponse.json({ ok: true, ...result, cycle: undefined });
  } catch (error) {
    markWebhookProcessed(
      payload.workoutId,
      error instanceof Error ? `error:${error.message}` : "error",
    );
    return NextResponse.json({ ok: true, processed: false });
  }
}
