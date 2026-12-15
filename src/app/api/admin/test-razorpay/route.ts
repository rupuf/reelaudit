import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const saved = await getAllSettings();
    const keyId = String(body.razorpay_key_id ?? saved.razorpay_key_id).trim();
    const keySecret = String(body.razorpay_key_secret ?? saved.razorpay_key_secret).trim();

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { ok: false, message: "Please enter both Razorpay Key ID and Key Secret first." },
        { status: 400 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders?count=1", {
      headers: { Authorization: `Basic ${auth}` },
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        error?: { description?: string };
      };
      return NextResponse.json(
        {
          ok: false,
          message:
            errJson.error?.description ||
            `Razorpay authentication failed (HTTP ${res.status}). Verify Key ID & Secret.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Connected cleanly to Razorpay (${keyId.startsWith("rzp_live_") ? "LIVE" : "TEST"} credentials verified)!`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Network error testing Razorpay." },
      { status: 500 }
    );
  }
}
