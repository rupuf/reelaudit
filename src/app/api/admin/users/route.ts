import { NextRequest, NextResponse } from "next/server";
import { computeAccessState, getSessionUser, toUserPublic } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const pub = await getPublicSettings();
  const rows = await dbAll<Parameters<typeof toUserPublic>[0]>(
    "SELECT * FROM users ORDER BY created_at DESC"
  );

  const users = rows.map((r) => {
    const u = toUserPublic(r);
    return { ...u, access: computeAccessState(u, pub) };
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const userId = String(body.userId || "").trim();
    const action = String(body.action || "").trim();

    if (!userId || !action) {
      return NextResponse.json({ error: "userId and action required." }, { status: 400 });
    }

    const target = await dbGet<Parameters<typeof toUserPublic>[0]>(
      "SELECT * FROM users WHERE id = ?",
      userId
    );
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const pub = await getPublicSettings();

    if (action === "grant_starter_30d") {
      const exp = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
      await dbRun(
        "UPDATE users SET subscription_status = 'active', subscription_plan = 'starter', subscription_expires_at = ? WHERE id = ?",
        exp,
        userId
      );
    } else if (action === "grant_pro_30d") {
      const exp = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
      await dbRun(
        "UPDATE users SET subscription_status = 'active', subscription_plan = 'pro', subscription_expires_at = ? WHERE id = ?",
        exp,
        userId
      );
    } else if (action === "reset_trial_3d") {
      const exp = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
      await dbRun(
        "UPDATE users SET subscription_status = 'active', subscription_plan = 'starter', subscription_expires_at = ? WHERE id = ?",
        exp,
        userId
      );
    } else if (action === "expire_sub") {
      const past = new Date(Date.now() - 3600 * 1000).toISOString();
      await dbRun(
        "UPDATE users SET subscription_status = 'expired', subscription_plan = 'none', subscription_expires_at = ?, trial_ends_at = ? WHERE id = ?",
        past,
        past,
        userId
      );
    } else if (action === "toggle_admin") {
      if (userId === admin.id) {
        return NextResponse.json({ error: "Cannot demote yourself." }, { status: 400 });
      }
      const nextRole = target.role === "admin" ? "user" : "admin";
      await dbRun("UPDATE users SET role = ? WHERE id = ?", nextRole, userId);
    } else if (action === "delete_user") {
      if (userId === admin.id) {
        return NextResponse.json({ error: "Cannot delete current admin account." }, { status: 400 });
      }
      await dbRun("DELETE FROM users WHERE id = ?", userId);
      return NextResponse.json({ ok: true, deleted: true });
    } else {
      return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
    }

    const updated = await dbGet<Parameters<typeof toUserPublic>[0]>(
      "SELECT * FROM users WHERE id = ?",
      userId
    );
    if (!updated) throw new Error("User not found.");
    const u = toUserPublic(updated);
    return NextResponse.json({ ok: true, user: { ...u, access: computeAccessState(u, pub) } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "User update failed." },
      { status: 500 }
    );
  }
}
