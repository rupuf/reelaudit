"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Crown } from "lucide-react";
import Navbar from "@/components/Navbar";
import PaywallModal from "@/components/PaywallModal";
import { useAuth } from "@/components/AuthProvider";

export default function PricingPage() {
  const { user, publicSettings } = useAuth();
  const [payOpen, setPayOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#060607] text-[#F5F5F2]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0D0D10] px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A1F]" />
            {publicSettings.trialDays}-Day Free Trial → Simple ₹{publicSettings.monthlyPriceInr}/mo Plan
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-5xl">
            One Studio Plan.{" "}
            <span className="font-serif font-normal italic">Everything included.</span>
          </h1>
          <p className="mt-3 text-sm text-[#8A8A93]">
            Start auditing your Reels &amp; YouTube videos free for {publicSettings.trialDays}{" "}
            days. Upgrade anytime with UPI, Cards, or NetBanking.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Free Trial */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-7">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#8A8A93]">
                TRY RISK-FREE
              </span>
              <h2 className="mt-3 text-xl font-bold text-[#F5F5F2]">
                {publicSettings.trialDays}-Day Free Trial
              </h2>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-bold text-[#F5F5F2]">₹0</span>
                <span className="font-mono text-xs text-[#8A8A93]">
                  for {publicSettings.trialDays} days
                </span>
              </div>
              <p className="mt-2 text-xs text-[#8A8A93]">
                Includes {publicSettings.trialAuditLimit} full video audits to test hook analysis,
                silences &amp; safe zones.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#B4B4BC]">
                {[
                  "Audio, Silence & Frame Telemetry",
                  "Deep Spoken Hook & Visual AI Audit",
                  "Predicted Retention Curve & Cut Plan",
                  "Instagram Reels & YouTube Shorts Safe-Zone HUD",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={user ? "/studio" : "/signup"}
              className="mt-7 block w-full rounded-xl border border-white/15 bg-white/[0.05] py-3 text-center text-xs font-bold text-[#F5F5F2] transition hover:bg-white/[0.1]"
            >
              {user ? "Open Studio" : `Start ${publicSettings.trialDays}-Day Free Trial`}
            </Link>
          </div>

          {/* Creator Pro ₹299/mo */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#FF5A1F]/40 bg-[#0F0F13] p-7 shadow-[0_20px_80px_rgba(255,90,31,0.08)]">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  <Crown className="h-3.5 w-3.5" />
                  CREATOR PRO
                </span>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  Best Value
                </span>
              </div>
              <h2 className="mt-3 text-xl font-bold text-[#F5F5F2]">
                {publicSettings.siteName} Pro Monthly
              </h2>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-bold text-[#F5F5F2]">
                  ₹{publicSettings.monthlyPriceInr}
                </span>
                <span className="font-mono text-xs text-[#8A8A93]">/ month</span>
              </div>
              <p className="mt-2 text-xs text-[#8A8A93]">
                For consistent Instagram &amp; YouTube creators scaling views every week.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#D4D4DC]">
                {[
                  "Unlimited Monthly Video Audits (Reels, Shorts, Long-Form)",
                  "3 Rewritten Viral Hooks (Hinglish & English)",
                  "Complete Timestamped Mistakes + Cut Plan",
                  "1-Click Export Print/PDF Audit Reports",
                  "Saved Cloud Audit History & Instant UPI Checkout",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => setPayOpen(true)}
                className="mt-7 w-full rounded-xl bg-[#F5F5F2] py-3 text-center text-xs font-bold text-[#060607] transition hover:bg-white"
              >
                Upgrade Now — ₹{publicSettings.monthlyPriceInr}/mo
              </button>
            ) : (
              <Link
                href="/signup"
                className="mt-7 block w-full rounded-xl bg-[#F5F5F2] py-3 text-center text-xs font-bold text-[#060607] transition hover:bg-white"
              >
                Start {publicSettings.trialDays}-Day Free Trial First
              </Link>
            )}
          </div>
        </div>
      </main>

      <PaywallModal open={payOpen} onClose={() => setPayOpen(false)} />
    </div>
  );
}
