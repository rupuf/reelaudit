import crypto from "crypto";
import { cookies } from "next/headers";
import { dbGet, dbRun } from "./db";
import { getPublicSettings } from "./settings";
import { AccessState, PlanTier, PublicSettings, UserPublic } from "@/types/audit";

export const SESSION_COOKIE = "reelaudit_session";

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  trial_starts_at: string;
  trial_ends_at: string;
  subscription_status: string;
  subscription_plan?: string;
  subscription_expires_at: string | null;
  audits_count: number;
  created_at: string;
}

export function toUserPublic(row: DbUserRow): UserPublic {
  const rawPlan = row.subscription_plan;
  const subscriptionPlan: PlanTier =
    rawPlan === "pro" || rawPlan === "starter" ? rawPlan : "none";
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === "admin" ? "admin" : "user",
    trialStartsAt: row.trial_starts_at,
    trialEndsAt: row.trial_ends_at,
    subscriptionStatus:
      row.subscription_status === "active"
        ? "active"
        : row.subscription_status === "trial"
          ? "trial"
          : row.subscription_status === "none"
            ? "none"
            : "expired",
    subscriptionPlan,
    subscriptionExpiresAt: row.subscription_expires_at,
    auditsCount: Number(row.audits_count || 0),
    createdAt: row.created_at,
  };
}

export function computeAccessState(
  user: UserPublic | null,
  pub: PublicSettings
): AccessState {
  if (!user) {
    return {
      hasAccess: false,
      hasProFeatures: false,
      plan: "none",
      status: "expired",
      daysLeft: 0,
      hoursLeft: 0,
      auditsUsed: 0,
      trialLimit: 0,
      trialLimitReached: false,
      starterPrice: pub.starterPriceInr,
      proPrice: pub.proPriceInr,
      monthlyPrice: pub.starterPriceInr,
      trialDays: pub.trialDays,
      reason: `Please log in and subscribe to Starter (₹${pub.starterPriceInr}/mo) or Pro (₹${pub.proPriceInr}/mo).`,
    };
  }

  if (user.role === "admin") {
    return {
      hasAccess: true,
      hasProFeatures: true,
      plan: "admin",
      status: "admin",
      daysLeft: 999,
      hoursLeft: 999 * 24,
      auditsUsed: user.auditsCount,
      trialLimit: 9999,
      trialLimitReached: false,
      starterPrice: pub.starterPriceInr,
      proPrice: pub.proPriceInr,
      monthlyPrice: pub.starterPriceInr,
      trialDays: pub.trialDays,
    };
  }

  const now = Date.now();

  if (user.subscriptionStatus === "active" && user.subscriptionExpiresAt) {
    const expMs = new Date(user.subscriptionExpiresAt).getTime();
    if (expMs > now) {
      const hoursLeft = Math.max(1, Math.ceil((expMs - now) / (1000 * 3600)));
      const daysLeft = Math.max(1, Math.ceil(hoursLeft / 24));
      const isPro = user.subscriptionPlan === "pro";
      return {
        hasAccess: true,
        hasProFeatures: isPro,
        plan: isPro ? "pro" : "starter",
        status: isPro ? "pro" : "starter",
        daysLeft,
        hoursLeft,
        auditsUsed: user.auditsCount,
        trialLimit: 9999,
        trialLimitReached: false,
        starterPrice: pub.starterPriceInr,
        proPrice: pub.proPriceInr,
        monthlyPrice: isPro ? pub.proPriceInr : pub.starterPriceInr,
        trialDays: pub.trialDays,
      };
    }
  }

  return {
    hasAccess: false,
    hasProFeatures: false,
    plan: "none",
    status: "expired",
    daysLeft: 0,
    hoursLeft: 0,
    auditsUsed: user.auditsCount,
    trialLimit: 0,
    trialLimitReached: false,
    starterPrice: pub.starterPriceInr,
    proPrice: pub.proPriceInr,
    monthlyPrice: pub.starterPriceInr,
    trialDays: pub.trialDays,
    reason: `Active subscription required. Choose Starter (₹${pub.starterPriceInr}/mo) or Pro (₹${pub.proPriceInr}/mo) to unlock ReelAudit.`,
  };
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 86400 * 1000);

  await dbRun(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    token,
    userId,
    expires.toISOString(),
    now.toISOString()
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });

  return token;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await dbRun("DELETE FROM sessions WHERE token = ?", token);
  }
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<UserPublic | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await dbGet<{ user_id: string; expires_at: string }>(
    "SELECT user_id, expires_at FROM sessions WHERE token = ?",
    token
  );

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await dbRun("DELETE FROM sessions WHERE token = ?", token);
    return null;
  }

  const userRow = await dbGet<DbUserRow>(
    "SELECT * FROM users WHERE id = ?",
    session.user_id
  );

  if (!userRow) return null;
  return toUserPublic(userRow);
}
