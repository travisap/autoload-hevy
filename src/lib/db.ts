import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { decryptSecret, encryptSecret } from "./crypto";
import type { MesocyclePlan } from "./engine";
import type { RoutineDraft } from "./routine";

export interface StoredUser {
  id: string;
  hevyUserId: string;
  username: string | null;
  profilePic: string | null;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: number;
  weightUnit: "lb" | "kg";
}

export interface StoredCycle {
  id: string;
  userId: string;
  status: "draft" | "active" | "complete";
  currentWeek: number;
  routineId: string | null;
  plan: MesocyclePlan;
  completedWeeks: number[];
  lastWorkoutId: string | null;
  suggested1RMs: Record<string, number> | null;
  baseRoutine: RoutineDraft | null;
  completedRoutineIds: string[];
}

const globalForDb = globalThis as unknown as { mesocycleDb?: Database.Database };

function dbPath(): string {
  const configured = process.env.DATABASE_PATH || path.join("data", "autoload.db");
  return path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
}

export function getDb(): Database.Database {
  if (globalForDb.mesocycleDb) return globalForDb.mesocycleDb;
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      hevy_user_id TEXT UNIQUE NOT NULL,
      username TEXT,
      profile_pic TEXT,
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      token_expires_at INTEGER NOT NULL,
      weight_unit TEXT NOT NULL DEFAULT 'lb',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS oauth_states (
      state TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL,
      current_week INTEGER NOT NULL,
      routine_id TEXT,
      plan_json TEXT NOT NULL,
      completed_weeks TEXT NOT NULL,
      last_workout_id TEXT,
      suggested_1rms TEXT,
      base_routine_json TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS webhook_events (
      workout_id TEXT PRIMARY KEY,
      user_id TEXT,
      received_at INTEGER NOT NULL,
      processed_at INTEGER,
      status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS routine_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      at INTEGER NOT NULL
    );
  `);
  ensureCycleColumns(db);
  globalForDb.mesocycleDb = db;
  return db;
}

function ensureCycleColumns(db: Database.Database): void {
  const columns = db.prepare("PRAGMA table_info(cycles)").all() as Array<{ name: string }>;
  if (!columns.some((column) => column.name === "completed_routine_ids")) {
    db.exec("ALTER TABLE cycles ADD COLUMN completed_routine_ids TEXT");
  }
}

function mapUser(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    hevyUserId: String(row.hevy_user_id),
    username: (row.username as string) ?? null,
    profilePic: (row.profile_pic as string) ?? null,
    accessToken: decryptSecret(String(row.access_token)),
    refreshToken: decryptSecret(String(row.refresh_token)),
    tokenExpiresAt: Number(row.token_expires_at),
    weightUnit: row.weight_unit === "kg" ? "kg" : "lb",
  };
}

export function upsertUser(input: {
  hevyUserId: string;
  username?: string | null;
  profilePic?: string | null;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  weightUnit?: "lb" | "kg";
}): StoredUser {
  const db = getDb();
  const now = Date.now();
  const existing = db
    .prepare("SELECT * FROM users WHERE hevy_user_id = ?")
    .get(input.hevyUserId) as Record<string, unknown> | undefined;
  const id = existing ? String(existing.id) : crypto.randomUUID();
  db.prepare(
    `INSERT INTO users (id, hevy_user_id, username, profile_pic, access_token, refresh_token, token_expires_at, weight_unit, created_at, updated_at)
     VALUES (@id, @hevy_user_id, @username, @profile_pic, @access_token, @refresh_token, @token_expires_at, @weight_unit, @created_at, @updated_at)
     ON CONFLICT(hevy_user_id) DO UPDATE SET
       username=excluded.username,
       profile_pic=excluded.profile_pic,
       access_token=excluded.access_token,
       refresh_token=excluded.refresh_token,
       token_expires_at=excluded.token_expires_at,
       weight_unit=excluded.weight_unit,
       updated_at=excluded.updated_at`,
  ).run({
    id,
    hevy_user_id: input.hevyUserId,
    username: input.username ?? (existing?.username as string) ?? null,
    profile_pic: input.profilePic ?? (existing?.profile_pic as string) ?? null,
    access_token: encryptSecret(input.accessToken),
    refresh_token: encryptSecret(input.refreshToken),
    token_expires_at: now + input.expiresIn * 1000,
    weight_unit: input.weightUnit ?? (existing?.weight_unit as string) ?? "lb",
    created_at: existing ? Number(existing.created_at) : now,
    updated_at: now,
  });
  return getUserById(id)!;
}

export function getUserById(id: string): StoredUser | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapUser(row) : null;
}

export function getUserByHevyId(hevyUserId: string): StoredUser | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE hevy_user_id = ?")
    .get(hevyUserId) as Record<string, unknown> | undefined;
  return row ? mapUser(row) : null;
}

export function updateUserTokens(
  userId: string,
  accessToken: string,
  refreshToken: string,
  expiresIn: number,
): void {
  getDb()
    .prepare(
      `UPDATE users SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = ? WHERE id = ?`,
    )
    .run(
      encryptSecret(accessToken),
      encryptSecret(refreshToken),
      Date.now() + expiresIn * 1000,
      Date.now(),
      userId,
    );
}

export function updateUserUnit(userId: string, unit: "lb" | "kg"): void {
  getDb()
    .prepare("UPDATE users SET weight_unit = ?, updated_at = ? WHERE id = ?")
    .run(unit, Date.now(), userId);
}

export function createSession(userId: string): string {
  const id = crypto.randomUUID();
  getDb()
    .prepare("INSERT INTO sessions (id, user_id, created_at) VALUES (?, ?, ?)")
    .run(id, userId, Date.now());
  return id;
}

export function getSessionUser(sessionId: string | undefined): StoredUser | null {
  if (!sessionId) return null;
  const row = getDb()
    .prepare("SELECT user_id FROM sessions WHERE id = ?")
    .get(sessionId) as { user_id: string } | undefined;
  return row ? getUserById(row.user_id) : null;
}

export function deleteSession(sessionId: string): void {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export function saveOauthState(state: string): void {
  getDb()
    .prepare("INSERT OR REPLACE INTO oauth_states (state, created_at) VALUES (?, ?)")
    .run(state, Date.now());
}

export function consumeOauthState(state: string): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT created_at FROM oauth_states WHERE state = ?")
    .get(state) as { created_at: number } | undefined;
  db.prepare("DELETE FROM oauth_states WHERE state = ?").run(state);
  if (!row) return false;
  return Date.now() - row.created_at < 10 * 60 * 1000;
}

function mapCycle(row: Record<string, unknown>): StoredCycle {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    status: row.status as StoredCycle["status"],
    currentWeek: Number(row.current_week),
    routineId: (row.routine_id as string) ?? null,
    plan: JSON.parse(String(row.plan_json)) as MesocyclePlan,
    completedWeeks: JSON.parse(String(row.completed_weeks)) as number[],
    lastWorkoutId: (row.last_workout_id as string) ?? null,
    suggested1RMs: row.suggested_1rms
      ? (JSON.parse(String(row.suggested_1rms)) as Record<string, number>)
      : null,
    baseRoutine: row.base_routine_json
      ? (JSON.parse(String(row.base_routine_json)) as RoutineDraft)
      : null,
    completedRoutineIds: row.completed_routine_ids
      ? (JSON.parse(String(row.completed_routine_ids)) as string[])
      : [],
  };
}

export function saveCycle(cycle: StoredCycle): void {
  const now = Date.now();
  getDb()
    .prepare(
      `INSERT INTO cycles (id, user_id, status, current_week, routine_id, plan_json, completed_weeks, last_workout_id, suggested_1rms, base_routine_json, completed_routine_ids, created_at, updated_at)
       VALUES (@id, @user_id, @status, @current_week, @routine_id, @plan_json, @completed_weeks, @last_workout_id, @suggested_1rms, @base_routine_json, @completed_routine_ids, @created_at, @updated_at)
       ON CONFLICT(id) DO UPDATE SET
         status=excluded.status,
         current_week=excluded.current_week,
         routine_id=excluded.routine_id,
         plan_json=excluded.plan_json,
         completed_weeks=excluded.completed_weeks,
         last_workout_id=excluded.last_workout_id,
         suggested_1rms=excluded.suggested_1rms,
         base_routine_json=excluded.base_routine_json,
         completed_routine_ids=excluded.completed_routine_ids,
         updated_at=excluded.updated_at`,
    )
    .run({
      id: cycle.id,
      user_id: cycle.userId,
      status: cycle.status,
      current_week: cycle.currentWeek,
      routine_id: cycle.routineId,
      plan_json: JSON.stringify(cycle.plan),
      completed_weeks: JSON.stringify(cycle.completedWeeks),
      last_workout_id: cycle.lastWorkoutId,
      suggested_1rms: cycle.suggested1RMs ? JSON.stringify(cycle.suggested1RMs) : null,
      base_routine_json: cycle.baseRoutine ? JSON.stringify(cycle.baseRoutine) : null,
      completed_routine_ids: JSON.stringify(cycle.completedRoutineIds ?? []),
      created_at: now,
      updated_at: now,
    });
}

export function getActiveCycle(userId: string): StoredCycle | null {
  const row = getDb()
    .prepare(
      `SELECT * FROM cycles WHERE user_id = ? AND status IN ('draft','active','complete') ORDER BY updated_at DESC LIMIT 1`,
    )
    .get(userId) as Record<string, unknown> | undefined;
  return row ? mapCycle(row) : null;
}

export function getCycleByRoutine(userId: string, routineId: string): StoredCycle | null {
  const cycle = getActiveCycle(userId);
  if (!cycle || cycle.status !== "active") return null;
  if (cycle.routineId === routineId) return cycle;
  const layoutIds =
    cycle.plan.routineLayout?.groups
      .map((group) => group.routineId)
      .filter((id): id is string => Boolean(id)) ?? [];
  return layoutIds.includes(routineId) ? cycle : null;
}

export function rememberWebhook(workoutId: string, userId: string): boolean {
  const result = getDb()
    .prepare(
      `INSERT OR IGNORE INTO webhook_events (workout_id, user_id, received_at, status) VALUES (?, ?, ?, 'received')`,
    )
    .run(workoutId, userId, Date.now());
  return result.changes === 1;
}

export function markWebhookProcessed(workoutId: string, status: string): void {
  getDb()
    .prepare(
      `UPDATE webhook_events SET processed_at = ?, status = ? WHERE workout_id = ?`,
    )
    .run(Date.now(), status, workoutId);
}

export function countRecentRoutineUpdates(userId: string): number {
  const since = Date.now() - 5 * 60 * 1000;
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) as count FROM routine_updates WHERE user_id = ? AND at >= ?`,
    )
    .get(userId, since) as { count: number };
  return row.count;
}

export function recordRoutineUpdate(userId: string): void {
  getDb()
    .prepare(`INSERT INTO routine_updates (user_id, at) VALUES (?, ?)`)
    .run(userId, Date.now());
}

export function deleteUserData(userId: string): void {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM cycles WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM routine_updates WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM webhook_events WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM users WHERE id = ?").run(userId);
}
