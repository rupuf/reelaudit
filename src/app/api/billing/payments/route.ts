import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await dbAll(
    `SELECT id, user_id as "userId", user_email as "userEmail", amount_inr as "amountInr", currency, status, mode,
            razorpay_order_id as "razorpayOrderId", razorpay_payment_id as "razorpayPaymentId", plan_name as "planName", created_at as "createdAt"
     FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`,
    user.id
  );

  return NextResponse.json({ payments: rows });
}
