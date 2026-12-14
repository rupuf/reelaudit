import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/crypto";
import { getPublicSettings } from "@/lib/settings";
import { computeAccessState, createSession, toUserPublic } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const db = getDb();
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
      | (Parameters<typeof toUserPublic>[0] & { password_hash: string })
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(row.id);
    const pub = getPublicSettings();
    const user = toUserPublic(row);
    const access = computeAccessState(user, pub);

    return NextResponse.json({ user, access, publicSettings: pub });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed." },
      { status: 500 }
    );
  }
}
