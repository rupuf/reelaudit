export type PlatformType = "Instagram Reels" | "YouTube Shorts" | "YouTube Long";
export type LanguageMode = "Hinglish" | "English";
export type MistakeSeverity = "critical" | "warning" | "tip";

export interface VideoSpecs {
  width: number;
  height: number;
  fps: number;
  duration: number;
  fileSizeMB: number;
  aspectRatio: string;
  codec: string;
  hasAudio: boolean;
}

export interface KeyframeItem {
  timestamp: number;
  dataUrl: string;
}

export interface LocalTelemetry {
  specs: VideoSpecs;
  audio: {
    leadingSilenceSec: number;
    deadAirSegments: Array<{ start: number; end: number; duration: number }>;
    totalDeadAirSec: number;
    avgEnergy: number;
    energyVariance: number;
    loudnessScore: number;
  };
  visual: {
    cutTimestamps: number[];
    totalCuts: number;
    avgCutIntervalSec: number;
    longestStaticStretch: { start: number; end: number; duration: number };
    brightnessScore: number;
    sharpnessScore: number;
    safeZoneWarnings: string[];
  };
  keyframes: KeyframeItem[];
}

export interface AuditMistake {
  id: string;
  timestamp: number;
  endTimestamp?: number;
  severity: MistakeSeverity;
  category: "Hook" | "Pacing" | "Audio" | "Visual" | "Safe Zone" | "CTA";
  title: string;
  description: string;
  fix: string;
}

export interface RetentionPoint {
  timeSec: number;
  label: string;
  retention: number;
  benchmark: number;
  note?: string;
  isDrop?: boolean;
}

export interface HookRewrite {
  style: string;
  hookText: string;
  visualDirection: string;
  whyItWorks: string;
}

export interface CutPlanItem {
  startSec: number;
  endSec: number;
  action: "Trim Silence" | "Add Punch-In" | "Insert B-Roll" | "Tighten Hook" | "Boost Audio";
  reason: string;
}

export interface SeoPack {
  titles: string[];
  caption: string;
  hashtags: string[];
  thumbnailIdea: string;
  ctaKeyword: string;
}

export interface RadarMetric {
  axis: string;
  score: number;
  fullMark: number;
}

export interface AuditReport {
  id: string;
  createdAt: string;
  fileName: string;
  platform: PlatformType;
  niche: string;
  language: LanguageMode;
  engine: "gemini" | "local" | "demo";
  warning?: string;
  overallVerdict: "Viral Ready" | "Strong Potential" | "Needs Hook Fix" | "High Drop Risk";
  summary: string;
  scores: {
    viralChance: number;
    hookScore: number;
    retentionScore: number;
    audioVisualScore: number;
  };
  radar: RadarMetric[];
  strengths: string[];
  priorityFixes: string[];
  mistakes: AuditMistake[];
  retentionCurve: RetentionPoint[];
  hookRewrites: HookRewrite[];
  cutPlan: CutPlanItem[];
  seo: SeoPack;
  telemetry: LocalTelemetry;
}

export type PlanTier = "none" | "starter" | "pro";

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  trialStartsAt: string;
  trialEndsAt: string;
  subscriptionStatus: "trial" | "active" | "expired" | "none";
  subscriptionPlan: PlanTier;
  subscriptionExpiresAt: string | null;
  auditsCount: number;
  createdAt: string;
}

export interface AccessState {
  hasAccess: boolean;
  hasProFeatures: boolean;
  plan: PlanTier | "admin";
  status: "admin" | "pro" | "starter" | "expired";
  daysLeft: number;
  hoursLeft: number;
  auditsUsed: number;
  trialLimit: number;
  trialLimitReached: boolean;
  starterPrice: number;
  proPrice: number;
  monthlyPrice: number;
  trialDays: number;
  reason?: string;
}

export interface PublicSettings {
  siteName: string;
  trialDays: number;
  starterPriceInr: number;
  proPriceInr: number;
  monthlyPriceInr: number;
  trialAuditLimit: number;
  razorpayConfigured: boolean;
  razorpayMode: "test" | "live";
  geminiConfigured: boolean;
  announcementBanner: string;
  supportEmail: string;
}

export interface AdminSettings {
  site_name: string;
  trial_days: string;
  monthly_price_inr: string;
  pro_price_inr: string;
  trial_audit_limit: string;
  razorpay_key_id: string;
  razorpay_key_secret: string;
  razorpay_mode: "test" | "live";
  ai_provider: "nvidia" | "gemini" | "openai" | "groq" | "openrouter" | "anthropic";
  ai_model: string;
  nvidia_api_key: string;
  gemini_api_key: string;
  openai_api_key: string;
  groq_api_key: string;
  openrouter_api_key: string;
  anthropic_api_key: string;
  announcement_banner: string;
  support_email: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userEmail: string;
  amountInr: number;
  currency: string;
  status: string;
  mode: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  planName: string;
  createdAt: string;
}
