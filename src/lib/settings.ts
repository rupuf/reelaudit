import { getDb } from "./db";
import { AdminSettings, PublicSettings } from "@/types/audit";

const SETTING_KEYS: Array<keyof AdminSettings> = [
  "site_name",
  "trial_days",
  "monthly_price_inr",
  "trial_audit_limit",
  "razorpay_key_id",
  "razorpay_key_secret",
  "razorpay_mode",
  "gemini_api_key",
  "announcement_banner",
  "support_email",
];

export function getAllSettings(): AdminSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM app_settings").all() as Array<{
    key: string;
    value: string;
  }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  return {
    site_name: map.site_name || "ReelAudit",
    trial_days: map.trial_days || "3",
    monthly_price_inr: map.monthly_price_inr || "299",
    trial_audit_limit: map.trial_audit_limit || "5",
    razorpay_key_id: map.razorpay_key_id || "",
    razorpay_key_secret: map.razorpay_key_secret || "",
    razorpay_mode: map.razorpay_mode === "live" ? "live" : "test",
    gemini_api_key: map.gemini_api_key || "",
    announcement_banner: map.announcement_banner || "",
    support_email: map.support_email || "support@reelaudit.ai",
  };
}

export function getPublicSettings(): PublicSettings {
  const s = getAllSettings();
  return {
    siteName: s.site_name,
    trialDays: Math.max(1, Number.parseInt(s.trial_days, 10) || 3),
    monthlyPriceInr: Math.max(1, Number.parseInt(s.monthly_price_inr, 10) || 299),
    trialAuditLimit: Math.max(1, Number.parseInt(s.trial_audit_limit, 10) || 5),
    razorpayConfigured: Boolean(s.razorpay_key_id.trim() && s.razorpay_key_secret.trim()),
    razorpayMode: s.razorpay_mode,
    geminiConfigured: Boolean(s.gemini_api_key.trim() || (process.env.GEMINI_API_KEY || "").trim()),
    announcementBanner: s.announcement_banner,
    supportEmail: s.support_email,
  };
}

export function updateSettings(partial: Partial<AdminSettings>): AdminSettings {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  for (const key of SETTING_KEYS) {
    if (partial[key] !== undefined) {
      stmt.run(key, String(partial[key]).trim(), nowIso);
    }
  }
  return getAllSettings();
}
