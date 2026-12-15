"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Crown } from "lucide-react";
import Navbar from "@/components/Navbar";
import PaywallModal from "@/components/PaywallModal";
import OfferCountdownBanner from "@/components/OfferCountdownBanner";
import { useAuth } from "@/components/AuthProvider";

export default function PricingPage() {
  const { user, publicSettings } = useAuth();
  const [payOpen, setPayOpen] = useState(false);
  const [defaultPlan, setDefaultPlan] = useState<"starter" | "pro">("pro");

  return (
    <div className="min-h-screen bg-[#060607] text-[#F5F5F2]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0D0D10] px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A1F]" />
            Starter ₹{publicSettings.starterPriceInr}/mo · Pro ₹{publicSettings.proPriceInr}/mo
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-5xl">
            Pick Your Creator{" "}
            <span className="font-serif font-normal italic">Studio Plan.</span>
          </h1>
          <p className="mt-3 text-sm text-[#8A8A93]">
            Instant activation with UPI, Cards, or NetBanking. Upgrade to Pro for extra AI viral packaging &amp; PDF exports.
          </p>
          <OfferCountdownBanner />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Starter ₹299/mo */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-7">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#8A8A93]">
                STARTER PLAN
              </span>
              <h2 className="mt-3 text-xl font-bold text-[#F5F5F2]">
                {publicSettings.siteName} Starter
              </h2>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-[#F5F5F2]">
                  ₹{publicSettings.starterPriceInr}
                </span>
                <span className="font-mono text-sm text-zinc-500 line-through">
                  ₹{publicSettings.starterPriceInr * 10}
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  90% OFF
                </span>
                <span className="font-mono text-xs text-[#8A8A93]">/ month</span>
              </div>
              <p className="mt-2 text-xs text-[#8A8A93]">
                Core video retention, hook diagnosis &amp; cut-plan audits for solo creators (up to 2 GB videos).
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#B4B4BC]">
                {[
                  "Full Video Hook & Retention Audit (Up to 2 GB)",
                  "Audio, Silence & Frame Telemetry",
                  "Predicted Retention Curve & Cut Plan",
                  "Instagram Reels & YouTube Shorts Safe-Zone HUD",
                  "Cloud Audit History Dashboard",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  setDefaultPlan("starter");
                  setPayOpen(true);
                }}
                className="mt-7 w-full rounded-xl border border-white/15 bg-white/[0.05] py-3 text-center text-xs font-bold text-[#F5F5F2] transition hover:bg-white/[0.1]"
              >
                Subscribe Starter — ₹{publicSettings.starterPriceInr}/mo
              </button>
            ) : (
              <Link
                href="/signup"
                className="mt-7 block w-full rounded-xl border border-white/15 bg-white/[0.05] py-3 text-center text-xs font-bold text-[#F5F5F2] transition hover:bg-white/[0.1]"
              >
                Create Account &amp; Subscribe (₹{publicSettings.starterPriceInr}/mo)
              </Link>
            )}
          </div>

          {/* Pro ₹499/mo */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#FF5A1F]/40 bg-[#0F0F13] p-7 shadow-[0_20px_80px_rgba(255,90,31,0.08)]">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  <Crown className="h-3.5 w-3.5" />
                  PRO PLAN
                </span>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  Extra Features
                </span>
              </div>
              <h2 className="mt-3 text-xl font-bold text-[#F5F5F2]">
                {publicSettings.siteName} Pro Monthly
              </h2>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-[#F5F5F2]">
                  ₹{publicSettings.proPriceInr}
                </span>
                <span className="font-mono text-sm text-zinc-500 line-through">
                  ₹{publicSettings.proPriceInr * 10}
                </span>
                <span className="rounded bg-[#FF5A1F]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF5A1F]">
                  90% OFF
                </span>
                <span className="font-mono text-xs text-[#8A8A93]">/ month</span>
              </div>
              <p className="mt-2 text-xs text-[#8A8A93]">
                Everything in Starter + Viral Title/Description Generator, 3 Hook Rewrites &amp; PDF Client Reports.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#D4D4DC]">
                {[
                  "Everything in Starter (Unlimited Audits up to 2 GB)",
                  "1-Click Viral Title, Description & 12+ SEO Tags Generator",
                  "3 AI-Rewritten Viral Hooks (Hinglish & English)",
                  "1-Click Export Print/PDF Client Audit Reports",
                  "Priority AI Vision Processing & Instant UPI Checkout",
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
                onClick={() => {
                  setDefaultPlan("pro");
                  setPayOpen(true);
                }}
                className="mt-7 w-full rounded-xl bg-[#F5F5F2] py-3 text-center text-xs font-bold text-[#060607] transition hover:bg-white"
              >
                Upgrade Pro — ₹{publicSettings.proPriceInr}/mo
              </button>
            ) : (
              <Link
                href="/signup"
                className="mt-7 block w-full rounded-xl bg-[#F5F5F2] py-3 text-center text-xs font-bold text-[#060607] transition hover:bg-white"
              >
                Create Account &amp; Get Pro (₹{publicSettings.proPriceInr}/mo)
              </Link>
            )}
          </div>
        </div>
      </main>

      <PaywallModal open={payOpen} defaultPlan={defaultPlan} onClose={() => setPayOpen(false)} />
    </div>
  );
}
