import path from "path";
import fs from "fs";
import { createRequire } from "module";
import type { Pool as PgPool } from "pg";
import { generateId, hashPassword } from "./crypto";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "reelaudit.db");

type SqliteDb = {
  exec: (sql: string) => void;
  prepare: (sql: string) => {
    get: (...params: unknown[]) => unknown;
    all: (...params: unknown[]) => unknown[];
    run: (...params: unknown[]) => unknown;
  };
};

declare global {
  var __reelAuditPgPool: PgPool | undefined;
  var __reelAuditSqlite: SqliteDb | undefined;
  var __reelAuditInitPromise: Promise<void> | undefined;
}

const usePostgres = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());

function toPgParams(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function getPgPool(): PgPool {
  if (!globalThis.__reelAuditPgPool) {
    const req = createRequire(import.meta.url);
    const { Pool } = req("pg") as { Pool: new (opts: Record<string, unknown>) => PgPool };
    globalThis.__reelAuditPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL?.includes("localhost")
        ? false
        : { rejectUnauthorized: false },
      max: 10,
    });
  }
  return globalThis.__reelAuditPgPool;
}

function getSqliteDb(): SqliteDb {
  if (!globalThis.__reelAuditSqlite) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const req = createRequire(import.meta.url);
    const { DatabaseSync } = req("node:sqlite") as {
      DatabaseSync: new (p: string) => SqliteDb;
    };
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    globalThis.__reelAuditSqlite = db;
  }
  return globalThis.__reelAuditSqlite;
}

async function rawRun(sql: string, params: unknown[] = []): Promise<void> {
  if (usePostgres) {
    await getPgPool().query(toPgParams(sql), params);
  } else {
    getSqliteDb().prepare(sql).run(...params);
  }
}

async function rawGet<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  if (usePostgres) {
    const res = await getPgPool().query(toPgParams(sql), params);
    return res.rows[0] as T | undefined;
  }
  return getSqliteDb().prepare(sql).get(...params) as T | undefined;
}

async function rawAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (usePostgres) {
    const res = await getPgPool().query(toPgParams(sql), params);
    return res.rows as T[];
  }
  return getSqliteDb().prepare(sql).all(...params) as T[];
}

async function runSchemaAndSeeds(): Promise<void> {
  const schemaStatements = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      trial_starts_at TEXT NOT NULL,
      trial_ends_at TEXT NOT NULL,
      subscription_status TEXT NOT NULL DEFAULT 'none',
      subscription_plan TEXT NOT NULL DEFAULT 'none',
      subscription_expires_at TEXT,
      audits_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS audits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      niche TEXT NOT NULL,
      language TEXT NOT NULL,
      engine TEXT NOT NULL,
      viral_score INTEGER NOT NULL,
      hook_score INTEGER NOT NULL,
      retention_score INTEGER NOT NULL,
      av_score INTEGER NOT NULL,
      verdict TEXT NOT NULL,
      report_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_email TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      mode TEXT NOT NULL,
      razorpay_order_id TEXT NOT NULL,
      razorpay_payment_id TEXT,
      razorpay_signature TEXT,
      plan_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
  ];

  for (const stmt of schemaStatements) {
    await rawRun(stmt);
  }

  // Safe migration for existing SQLite / Supabase tables adding subscription_plan
  try {
    await rawRun(`ALTER TABLE users ADD COLUMN subscription_plan TEXT NOT NULL DEFAULT 'none'`);
  } catch {
    // Column already exists
  }

  const nowIso = new Date().toISOString();
  const defaults: Array<[string, string]> = [
    ["site_name", "ReelAudit"],
    ["trial_days", "0"],
    ["monthly_price_inr", "299"],
    ["pro_price_inr", "499"],
    ["trial_audit_limit", "0"],
    ["razorpay_key_id", ""],
    ["razorpay_key_secret", ""],
    ["razorpay_mode", "test"],
    ["ai_provider", "nvidia"],
    ["nvidia_api_key", ""],
    ["gemini_api_key", ""],
    [
      "announcement_banner",
      "Starter Plan ₹299/mo & Pro Plan ₹499/mo — Unlock full creator retention & viral SEO tools today.",
    ],
    ["support_email", "support@reelaudit.ai"],
  ];

  for (const [k, v] of defaults) {
    await rawRun(
      `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING`,
      [k, v, nowIso]
    );
  }

  const adminRow = await rawGet<{ cnt: number | string }>(
    "SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'"
  );
  const cnt = Number(adminRow?.cnt || 0);
  if (cnt === 0) {
    const adminId = generateId("usr");
    const farFuture = new Date(Date.now() + 3650 * 86400 * 1000).toISOString();
    await rawRun(
      `INSERT INTO users (id, name, email, password_hash, role, trial_starts_at, trial_ends_at, subscription_status, subscription_plan, subscription_expires_at, audits_count, created_at)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, 'active', 'pro', ?, 0, ?)
       ON CONFLICT (email) DO NOTHING`,
      [
        adminId,
        "ReelAudit Admin",
        "admin@reelaudit.ai",
        hashPassword("Admin@1234"),
        nowIso,
        farFuture,
        farFuture,
        nowIso,
      ]
    );
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!globalThis.__reelAuditInitPromise) {
    globalThis.__reelAuditInitPromise = runSchemaAndSeeds().catch((err) => {
      globalThis.__reelAuditInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__reelAuditInitPromise;
}

export async function dbGet<T>(sql: string, ...params: unknown[]): Promise<T | undefined> {
  await ensureDbReady();
  return rawGet<T>(sql, params);
}

export async function dbAll<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  await ensureDbReady();
  return rawAll<T>(sql, params);
}

export async function dbRun(sql: string, ...params: unknown[]): Promise<void> {
  await ensureDbReady();
  await rawRun(sql, params);
}
