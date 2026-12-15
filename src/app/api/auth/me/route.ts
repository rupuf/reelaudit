import { NextResponse } from "next/server";
import { computeAccessState, getSessionUser } from "@/lib/auth";
import { getPublicSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function GET() {
  const publicSettings = await getPublicSettings();
  const user = await getSessionUser();
  const access = computeAccessState(user, publicSettings);
  return NextResponse.json({ user, access, publicSettings });
}
