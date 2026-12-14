import path from "path";
import fs from "fs";
import { DatabaseSync } from "node:sqlite";
import { generateId, hashPassword } from "./crypto";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "reelaudit.db");

declare global {
  var __reelAuditDb: DatabaseSync | undefined;
}

function initDatabase(): DatabaseSync {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      trial_starts_at TEXT NOT NULL,
      trial_ends_at TEXT NOT NULL,
      subscription_status TEXT NOT NULL DEFAULT 'trial',
      subscription_expires_at TEXT,
      audits_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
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
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      mode TEXT NOT NULL,
      razorpay_order_id TEXT NOT NULL,
      razorpay_payment_id TEXT,
      razorpay_signature TEXT,
      plan_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const nowIso = new Date().toISOString();

  // Seed default SaaS settings
  const defaults: Array<[string, string]> = [
    ["site_name", "ReelAudit"],
    ["trial_days", "3"],
    ["monthly_price_inr", "299"],
    ["trial_audit_limit", "5"],
    ["razorpay_key_id", ""],
    ["razorpay_key_secret", ""],
    ["razorpay_mode", "test"],
    ["gemini_api_key", ""],
    [
      "announcement_banner",
      "Launch Offer: Start your 3-Day Free Trial today — then just ₹299/month (UPI & Cards).",
    ],
    ["support_email", "support@reelaudit.ai"],
  ];

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)"
  );
  for (const [k, v] of defaults) {
    insertSetting.run(k, v, nowIso);
  }

  // Seed default Admin user if none exists
  const adminCount = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'")
    .get() as { cnt: number };

  if (!adminCount || adminCount.cnt === 0) {
    const adminId = generateId("usr");
    const farFuture = new Date(Date.now() + 3650 * 86400 * 1000).toISOString();
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, trial_starts_at, trial_ends_at, subscription_status, subscription_expires_at, audits_count, created_at)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, 'active', ?, 0, ?)`
    ).run(
      adminId,
      "ReelAudit Admin",
      "admin@reelaudit.ai",
      hashPassword("Admin@1234"),
      nowIso,
      farFuture,
      farFuture,
      nowIso
    );
  }

  return db;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__reelAuditDb) {
    globalThis.__reelAuditDb = initDatabase();
  }
  return globalThis.__reelAuditDb;
}
