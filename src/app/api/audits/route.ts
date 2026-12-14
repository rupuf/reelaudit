import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AuditReport } from "@/types/audit";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, file_name, platform, niche, language, engine, viral_score, hook_score, retention_score, av_score, verdict, created_at
       FROM audits WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
    .all(user.id) as Array<{
    id: string;
    file_name: string;
    platform: string;
    niche: string;
    language: string;
    engine: string;
    viral_score: number;
    hook_score: number;
    retention_score: number;
    av_score: number;
    verdict: string;
    created_at: string;
  }>;

  return NextResponse.json({ audits: rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const report = (await req.json()) as AuditReport;
    const db = getDb();
    const id = report.id || `demo_${Date.now()}`;
    db.prepare(
      `INSERT OR REPLACE INTO audits (id, user_id, file_name, platform, niche, language, engine, viral_score, hook_score, retention_score, av_score, verdict, report_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      report.fileName,
      report.platform,
      report.niche,
      report.language,
      report.engine,
      report.scores.viralChance,
      report.scores.hookScore,
      report.scores.retentionScore,
      report.scores.audioVisualScore,
      report.overallVerdict,
      JSON.stringify({ ...report, id }),
      report.createdAt || new Date().toISOString()
    );

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save audit" },
      { status: 500 }
    );
  }
}
