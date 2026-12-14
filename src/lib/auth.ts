import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { getPublicSettings } from "./settings";
import { AccessState, PublicSettings, UserPublic } from "@/types/audit";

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
  subscription_expires_at: string | null;
  audits_count: number;
  created_at: string;
}

export function toUserPublic(row: DbUserRow): UserPublic {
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
        : row.subscription_status === "expired"
          ? "expired"
          : "trial",
    subscriptionExpiresAt: row.subscription_expires_at,
    auditsCount: row.audits_count,
    createdAt: row.created_at,
  };
}

export function computeAccessState(
  user: UserPublic | null,
  settings?: PublicSettings
): AccessState {
  const pub = settings || getPublicSettings();

  if (!user) {
    return {
      hasAccess: false,
      status: "expired",
      daysLeft: 0,
      hoursLeft: 0,
      auditsUsed: 0,
      trialLimit: pub.trialAuditLimit,
      trialLimitReached: false,
      monthlyPrice: pub.monthlyPriceInr,
      trialDays: pub.trialDays,
      reason: "Please log in to audit videos.",
    };
  }

  if (user.role === "admin") {
    return {
      hasAccess: true,
      status: "admin",
      daysLeft: 999,
      hoursLeft: 999 * 24,
      auditsUsed: user.auditsCount,
      trialLimit: 9999,
      trialLimitReached: false,
      monthlyPrice: pub.monthlyPriceInr,
      trialDays: pub.trialDays,
    };
  }

  const now = Date.now();

  // Check active paid subscription
  if (user.subscriptionStatus === "active" && user.subscriptionExpiresAt) {
    const expMs = new Date(user.subscriptionExpiresAt).getTime();
    if (expMs > now) {
      const hoursLeft = Math.max(1, Math.ceil((expMs - now) / (1000 * 3600)));
      const daysLeft = Math.max(1, Math.ceil(hoursLeft / 24));
      return {
        hasAccess: true,
        status: "pro",
        daysLeft,
        hoursLeft,
        auditsUsed: user.auditsCount,
        trialLimit: 9999,
        trialLimitReached: false,
        monthlyPrice: pub.monthlyPriceInr,
        trialDays: pub.trialDays,
      };
    }
  }

  // Check 3-day free trial
  const trialEndMs = new Date(user.trialEndsAt).getTime();
  if (user.subscriptionStatus !== "expired" && trialEndMs > now) {
    const hoursLeft = Math.max(1, Math.ceil((trialEndMs - now) / (1000 * 3600)));
    const daysLeft = Math.max(1, Math.ceil(hoursLeft / 24));
    const trialLimitReached = user.auditsCount >= pub.trialAuditLimit;

    return {
      hasAccess: !trialLimitReached,
      status: trialLimitReached ? "expired" : "trial",
      daysLeft,
      hoursLeft,
      auditsUsed: user.auditsCount,
      trialLimit: pub.trialAuditLimit,
      trialLimitReached,
      monthlyPrice: pub.monthlyPriceInr,
      trialDays: pub.trialDays,
      reason: trialLimitReached
        ? `Free trial limit (${pub.trialAuditLimit} audits) used. Upgrade to Pro for ₹${pub.monthlyPriceInr}/mo!`
        : undefined,
    };
  }

  return {
    hasAccess: false,
    status: "expired",
    daysLeft: 0,
    hoursLeft: 0,
    auditsUsed: user.auditsCount,
    trialLimit: pub.trialAuditLimit,
    trialLimitReached: false,
    monthlyPrice: pub.monthlyPriceInr,
    trialDays: pub.trialDays,
    reason: `Your ${pub.trialDays}-day free trial has ended. Upgrade to Pro for ₹${pub.monthlyPriceInr}/month to continue!`,
  };
}

export async function createSession(userId: string): Promise<string> {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 86400 * 1000);

  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(token, userId, expires.toISOString(), now.toISOString());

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
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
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

  const db = getDb();
  const session = db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token = ?")
    .get(token) as { user_id: string; expires_at: string } | undefined;

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }

  const userRow = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(session.user_id) as DbUserRow | undefined;

  if (!userRow) return null;
  return toUserPublic(userRow);
}
