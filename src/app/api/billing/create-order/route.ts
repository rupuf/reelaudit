import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";
import { getDb } from "@/lib/db";
import { generateId } from "@/lib/crypto";

export const runtime = "nodejs";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const settings = getAllSettings();
  const amountInr = Math.max(1, Number.parseInt(settings.monthly_price_inr, 10) || 299);
  const amountPaise = amountInr * 100;
  const planName = `${settings.site_name} Pro Monthly`;
  const keyId = settings.razorpay_key_id.trim();
  const keySecret = settings.razorpay_key_secret.trim();
  const db = getDb();
  const nowIso = new Date().toISOString();

  // If Razorpay keys are configured in Admin Panel, create a real Razorpay Order
  if (keyId && keySecret) {
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `ra_${Date.now()}`,
          notes: {
            userId: user.id,
            userEmail: user.email,
            plan: planName,
          },
        }),
      });

      const rzpJson = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };

      if (!rzpRes.ok || !rzpJson.id) {
        return NextResponse.json(
          {
            error:
              rzpJson.error?.description ||
              `Razorpay rejected order creation (${rzpRes.status}). Check your Razorpay keys in Admin Panel.`,
          },
          { status: 502 }
        );
      }

      db.prepare(
        `INSERT INTO payments (id, user_id, user_email, amount_inr, currency, status, mode, razorpay_order_id, razorpay_payment_id, razorpay_signature, plan_name, created_at)
         VALUES (?, ?, ?, ?, 'INR', 'created', ?, ?, NULL, NULL, ?, ?)`
      ).run(
        generateId("pay"),
        user.id,
        user.email,
        amountInr,
        settings.razorpay_mode,
        rzpJson.id,
        planName,
        nowIso
      );

      return NextResponse.json({
        mode: "razorpay",
        razorpayMode: settings.razorpay_mode,
        keyId,
        orderId: rzpJson.id,
        amount: amountPaise,
        amountInr,
        currency: "INR",
        planName,
        user: { name: user.name, email: user.email },
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to connect to Razorpay." },
        { status: 502 }
      );
    }
  }

  // Fallback Sandbox Order when Razorpay keys have not been configured in Admin Panel yet
  const sandboxOrderId = `order_sandbox_${Date.now()}`;
  db.prepare(
    `INSERT INTO payments (id, user_id, user_email, amount_inr, currency, status, mode, razorpay_order_id, razorpay_payment_id, razorpay_signature, plan_name, created_at)
     VALUES (?, ?, ?, ?, 'INR', 'created', 'sandbox', ?, NULL, NULL, ?, ?)`
  ).run(generateId("pay"), user.id, user.email, amountInr, sandboxOrderId, planName, nowIso);

  return NextResponse.json({
    mode: "sandbox",
    orderId: sandboxOrderId,
    amount: amountPaise,
    amountInr,
    currency: "INR",
    planName,
    user: { name: user.name, email: user.email },
  });
}
