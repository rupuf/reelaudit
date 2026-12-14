import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT user_id, report_json FROM audits WHERE id = ?")
    .get(id) as { user_id: string; report_json: string } | undefined;

  if (!row) {
    return NextResponse.json({ error: "Audit not found" }, { status: 404 });
  }
  if (row.user_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ report: JSON.parse(row.report_json) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT user_id FROM audits WHERE id = ?")
    .get(id) as { user_id: string } | undefined;

  if (!row) {
    return NextResponse.json({ error: "Audit not found" }, { status: 404 });
  }
  if (row.user_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM audits WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
