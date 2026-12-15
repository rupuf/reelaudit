import { dbAll, dbRun } from "./db";
import { AdminSettings, PublicSettings } from "@/types/audit";

const SETTING_KEYS: Array<keyof AdminSettings> = [
  "site_name",
  "trial_days",
  "monthly_price_inr",
  "pro_price_inr",
  "trial_audit_limit",
  "razorpay_key_id",
  "razorpay_key_secret",
  "razorpay_mode",
  "ai_provider",
  "nvidia_api_key",
  "gemini_api_key",
  "announcement_banner",
  "support_email",
];

export async function getAllSettings(): Promise<AdminSettings> {
  const rows = await dbAll<{ key: string; value: string }>(
    "SELECT key, value FROM app_settings"
  );
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  return {
    site_name: map.site_name || "ReelAudit",
    trial_days: map.trial_days || "0",
    monthly_price_inr: map.monthly_price_inr || "299",
    pro_price_inr: map.pro_price_inr || "499",
    trial_audit_limit: map.trial_audit_limit || "0",
    razorpay_key_id: map.razorpay_key_id || "",
    razorpay_key_secret: map.razorpay_key_secret || "",
    razorpay_mode: map.razorpay_mode === "live" ? "live" : "test",
    ai_provider: map.ai_provider === "gemini" ? "gemini" : "nvidia",
    nvidia_api_key: map.nvidia_api_key || "",
    gemini_api_key: map.gemini_api_key || "",
    announcement_banner: map.announcement_banner || "",
    support_email: map.support_email || "support@reelaudit.ai",
  };
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const s = await getAllSettings();
  const starter = Math.max(1, Number.parseInt(s.monthly_price_inr, 10) || 299);
  const pro = Math.max(starter, Number.parseInt(s.pro_price_inr, 10) || 499);
  return {
    siteName: s.site_name,
    trialDays: Math.max(0, Number.parseInt(s.trial_days, 10) || 0),
    starterPriceInr: starter,
    proPriceInr: pro,
    monthlyPriceInr: starter,
    trialAuditLimit: Math.max(0, Number.parseInt(s.trial_audit_limit, 10) || 0),
    razorpayConfigured: Boolean(s.razorpay_key_id.trim() && s.razorpay_key_secret.trim()),
    razorpayMode: s.razorpay_mode,
    geminiConfigured: Boolean(
      s.nvidia_api_key.trim() ||
        s.gemini_api_key.trim() ||
        (process.env.NVIDIA_API_KEY || "").trim() ||
        (process.env.GEMINI_API_KEY || "").trim()
    ),
    announcementBanner: s.announcement_banner,
    supportEmail: s.support_email,
  };
}

export async function updateSettings(partial: Partial<AdminSettings>): Promise<AdminSettings> {
  const nowIso = new Date().toISOString();
  for (const key of SETTING_KEYS) {
    if (partial[key] !== undefined) {
      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        key,
        String(partial[key]).trim(),
        nowIso
      );
    }
  }
  return getAllSettings();
}
