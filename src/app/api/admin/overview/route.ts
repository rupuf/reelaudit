import { NextResponse } from "next/server";
import { computeAccessState, getSessionUser, toUserPublic } from "@/lib/auth";
import { dbAll, dbGet } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const pub = await getPublicSettings();
  const userRows = await dbAll<Parameters<typeof toUserPublic>[0]>(
    "SELECT * FROM users ORDER BY created_at DESC"
  );

  let activeTrials = 0;
  let activePros = 0;
  let activeStarters = 0;
  let expiredUsers = 0;

  for (const row of userRows) {
    const pubUser = toUserPublic(row);
    if (pubUser.role === "admin") continue;
    const acc = computeAccessState(pubUser, pub);
    if (acc.status === "pro") activePros += 1;
    else if (acc.status === "starter") activeStarters += 1;
    else expiredUsers += 1;
  }

  const paidAgg = await dbGet<{ rev: number | string; cnt: number | string }>(
    "SELECT COALESCE(SUM(amount_inr), 0) as rev, COUNT(*) as cnt FROM payments WHERE status = 'paid'"
  );

  const auditsAgg = await dbGet<{ cnt: number | string }>(
    "SELECT COUNT(*) as cnt FROM audits"
  );

  const recentAudits = await dbAll(
    `SELECT a.id, a.file_name, a.platform, a.niche, a.engine, a.viral_score, a.verdict, a.created_at, u.email as user_email
     FROM audits a LEFT JOIN users u ON a.user_id = u.id
     ORDER BY a.created_at DESC LIMIT 12`
  );

  const payments = await dbAll(
    `SELECT id, user_id as "userId", user_email as "userEmail", amount_inr as "amountInr", currency, status, mode,
            razorpay_order_id as "razorpayOrderId", razorpay_payment_id as "razorpayPaymentId", plan_name as "planName", created_at as "createdAt"
     FROM payments ORDER BY created_at DESC LIMIT 50`
  );

  const chartData: Array<{ day: string; signups: number; revenueInr: number }> = [];
  for (let d = 6; d >= 0; d--) {
    const dt = new Date(Date.now() - d * 86400 * 1000);
    const isoPrefix = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    const signups = userRows.filter((u) => u.created_at.startsWith(isoPrefix)).length;
    const revRow = await dbGet<{ s: number | string }>(
      "SELECT COALESCE(SUM(amount_inr), 0) as s FROM payments WHERE status = 'paid' AND created_at LIKE ?",
      `${isoPrefix}%`
    );
    chartData.push({ day: label, signups, revenueInr: Number(revRow?.s || 0) });
  }

  return NextResponse.json({
    kpis: {
      totalUsers: userRows.length,
      activeTrials,
      activeStarters,
      activePros,
      expiredUsers,
      totalRevenueInr: Number(paidAgg?.rev || 0),
      paidOrdersCount: Number(paidAgg?.cnt || 0),
      totalAudits: Number(auditsAgg?.cnt || 0),
    },
    chartData,
    recentAudits,
    payments,
  });
}
