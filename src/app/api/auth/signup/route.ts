import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { generateId, hashPassword } from "@/lib/crypto";
import { getPublicSettings } from "@/lib/settings";
import { computeAccessState, createSession, toUserPublic } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    const pub = getPublicSettings();
    const now = new Date();
    const trialEnds = new Date(now.getTime() + pub.trialDays * 86400 * 1000);
    const id = generateId("usr");

    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, trial_starts_at, trial_ends_at, subscription_status, subscription_expires_at, audits_count, created_at)
       VALUES (?, ?, ?, ?, 'user', ?, ?, 'trial', NULL, 0, ?)`
    ).run(
      id,
      name,
      email,
      hashPassword(password),
      now.toISOString(),
      trialEnds.toISOString(),
      now.toISOString()
    );

    await createSession(id);
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as Parameters<typeof toUserPublic>[0];
    const user = toUserPublic(row);
    const access = computeAccessState(user, pub);

    return NextResponse.json({ user, access, publicSettings: pub }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Signup failed." },
      { status: 500 }
    );
  }
}
