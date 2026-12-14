import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { computeAccessState, getSessionUser, toUserPublic } from "@/lib/auth";
import { getAllSettings, getPublicSettings } from "@/lib/settings";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const orderId = String(body.razorpay_order_id || "").trim();
    const paymentId = String(body.razorpay_payment_id || "").trim();
    const signature = String(body.razorpay_signature || "").trim();
    const isSandbox = Boolean(body.sandbox);

    if (!orderId) {
      return NextResponse.json({ error: "Missing order ID." }, { status: 400 });
    }

    const db = getDb();
    const payRow = db
      .prepare("SELECT * FROM payments WHERE razorpay_order_id = ? AND user_id = ?")
      .get(orderId, user.id) as
      | { id: string; mode: string; status: string }
      | undefined;

    if (!payRow) {
      return NextResponse.json({ error: "Order not found for current user." }, { status: 404 });
    }

    const settings = getAllSettings();
    const keySecret = settings.razorpay_key_secret.trim();

    if (!isSandbox) {
      if (!keySecret || !paymentId || !signature) {
        return NextResponse.json(
          { error: "Missing Razorpay payment signature or secret." },
          { status: 400 }
        );
      }

      const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const expBuf = Buffer.from(expected, "hex");
      const sigBuf = Buffer.from(signature, "hex");
      if (expBuf.length !== sigBuf.length || !crypto.timingSafeEqual(expBuf, sigBuf)) {
        db.prepare("UPDATE payments SET status = 'failed' WHERE id = ?").run(payRow.id);
        return NextResponse.json(
          { error: "Razorpay signature verification failed." },
          { status: 400 }
        );
      }
    } else if (payRow.mode !== "sandbox") {
      return NextResponse.json(
        { error: "Sandbox confirmation is not allowed for live/test Razorpay orders." },
        { status: 403 }
      );
    }

    const finalPayId = paymentId || `pay_sandbox_${Date.now()}`;
    db.prepare(
      `UPDATE payments
       SET status = 'paid', razorpay_payment_id = ?, razorpay_signature = ?
       WHERE id = ?`
    ).run(finalPayId, signature || "sandbox_verified", payRow.id);

    // Activate 30-day Pro subscription cleanly (extend if already active)
    const baseMs =
      user.subscriptionStatus === "active" &&
      user.subscriptionExpiresAt &&
      new Date(user.subscriptionExpiresAt).getTime() > Date.now()
        ? new Date(user.subscriptionExpiresAt).getTime()
        : Date.now();
    const nextExpiry = new Date(baseMs + 30 * 86400 * 1000).toISOString();

    db.prepare(
      `UPDATE users SET subscription_status = 'active', subscription_expires_at = ? WHERE id = ?`
    ).run(nextExpiry, user.id);

    const freshRow = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(user.id) as unknown as Parameters<typeof toUserPublic>[0];
    const freshUser = toUserPublic(freshRow);
    const access = computeAccessState(freshUser, getPublicSettings());

    return NextResponse.json({
      ok: true,
      paymentId: finalPayId,
      user: freshUser,
      access,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification failed." },
      { status: 500 }
    );
  }
}
