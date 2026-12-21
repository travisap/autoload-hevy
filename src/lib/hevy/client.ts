import {
  getUserById,
  updateUserTokens,
  type StoredUser,
} from "../db";
import { refreshAccessToken } from "./oauth";
import { collectAllPages } from "./paginate";

const API_BASE = "https://api.hevyapp.com";
const refreshLocks = new Map<string, Promise<StoredUser>>();

export interface HevyRoutine {
  id: string;
  title: string;
  folder_id: number | null;
  notes?: string | null;
  exercises: Array<{
    title: string;
    rest_seconds: number | null;
    notes: string | null;
    exercise_template_id: string;
    superset_id: number | null;
    sets: Array<{
      type: string;
      weight_kg: number | null;
      reps: number | null;
      duration_seconds: number | null;
    }>;
  }>;
}

export interface HevyWorkout {
  id: string;
  title: string;
  routine_id: string | null;
  exercises: Array<{
    title: string;
    exercise_template_id: string;
    sets: Array<{
      type: string;
      weight_kg: number | null;
      reps: number | null;
    }>;
  }>;
}

export interface HevyTemplate {
  id: string;
  title: string;
  type: string;
  equipment: string;
  is_custom: boolean;
}

export interface HevyHistoryEntry {
  workout_start_time: string;
  weight_kg: number | null;
  reps: number | null;
  set_type: string;
}

async function ensureFreshUser(user: StoredUser): Promise<StoredUser> {
  if (user.tokenExpiresAt - Date.now() > 60_000) return user;
  const existing = refreshLocks.get(user.id);
  if (existing) return existing;
  const pending = (async () => {
    const clientId = process.env.HEVY_CLIENT_ID;
    const clientSecret = process.env.HEVY_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("Hevy OAuth is not configured");
    }
    const tokens = await refreshAccessToken({
      refreshToken: user.refreshToken,
      clientId,
      clientSecret,
    });
    updateUserTokens(
      user.id,
      tokens.access_token,
      tokens.refresh_token,
      tokens.expires_in,
    );
    return getUserById(user.id)!;
  })().finally(() => refreshLocks.delete(user.id));
  refreshLocks.set(user.id, pending);
  return pending;
}

async function hevyFetch<T>(
  user: StoredUser,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const fresh = await ensureFreshUser(user);
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${fresh.accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Hevy API ${path} failed (${response.status}): ${text}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function paginate<T>(
  user: StoredUser,
  path: string,
  key: string,
  pageSize: number,
): Promise<T[]> {
  return collectAllPages<T>(
    async (page, size) =>
      hevyFetch<Record<string, unknown>>(
        user,
        `${path}?page=${page}&pageSize=${size}`,
      ),
    key,
    pageSize,
  );
}

export async function getUserInfo(user: StoredUser) {
  return hevyFetch<{ data: { weight_unit?: string; username?: string } }>(
    user,
    "/v1/user/info",
  );
}

export async function listRoutines(user: StoredUser): Promise<HevyRoutine[]> {
  return paginate<HevyRoutine>(user, "/v1/routines", "routines", 10);
}

export async function getRoutine(user: StoredUser, routineId: string): Promise<HevyRoutine> {
  const data = await hevyFetch<{ routine: HevyRoutine }>(
    user,
    `/v1/routines/${routineId}`,
  );
  return data.routine;
}

export async function createRoutine(
  user: StoredUser,
  routine: Record<string, unknown>,
): Promise<HevyRoutine> {
  const data = await hevyFetch<{ routine: HevyRoutine }>(user, "/v1/routines", {
    method: "POST",
    body: JSON.stringify({ routine }),
  });
  return data.routine;
}

export async function updateRoutine(
  user: StoredUser,
  routineId: string,
  routine: Record<string, unknown>,
): Promise<HevyRoutine> {
  const data = await hevyFetch<{ routine: HevyRoutine }>(
    user,
    `/v1/routines/${routineId}`,
    {
      method: "PUT",
      body: JSON.stringify({ routine }),
    },
  );
  return data.routine;
}

export async function listTemplates(user: StoredUser): Promise<HevyTemplate[]> {
  try {
    return await paginate<HevyTemplate>(
      user,
      "/v1/exercise_templates",
      "exercise_templates",
      100,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("400")) throw error;
    return paginate<HevyTemplate>(
      user,
      "/v1/exercise_templates",
      "exercise_templates",
      10,
    );
  }
}

export async function getWorkout(user: StoredUser, workoutId: string): Promise<HevyWorkout> {
  return hevyFetch<HevyWorkout>(user, `/v1/workouts/${workoutId}`);
}

export async function listRecentWorkouts(user: StoredUser): Promise<HevyWorkout[]> {
  return paginate<HevyWorkout>(user, "/v1/workouts", "workouts", 10);
}

export async function getExerciseHistory(
  user: StoredUser,
  templateId: string,
): Promise<HevyHistoryEntry[]> {
  const data = await hevyFetch<{ exercise_history: HevyHistoryEntry[] }>(
    user,
    `/v1/exercise_history/${templateId}`,
  );
  return data.exercise_history ?? [];
}

export async function getLatestBodyWeightKg(user: StoredUser): Promise<number | null> {
  try {
    const data = await hevyFetch<{ body_measurements: Array<{ weight_kg: number | null }> }>(
      user,
      "/v1/body_measurements?page=1&pageSize=1",
    );
    return data.body_measurements?.[0]?.weight_kg ?? null;
  } catch {
    return null;
  }
}
