"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import BrandMark from "@/components/BrandMark";

export default function SignupPage() {
  const router = useRouter();
  const { publicSettings, refreshAuth } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Signup failed.");
      await refreshAuth();
      router.push("/studio");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#060607] text-[#F5F5F2] lg:grid-cols-12">
      {/* Left Dark Studio Brand Panel */}
      <div className="bg-studio-grid hidden flex-col justify-between border-r border-white/[0.08] bg-[#0B0B0E] p-10 lg:col-span-5 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark />
          <span className="text-lg font-bold tracking-tight text-[#F5F5F2]">
            {publicSettings.siteName}
          </span>
        </Link>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            {publicSettings.trialDays}-Day Free Trial • ₹0 Today
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#F5F5F2] sm:text-4xl">
            Turn raw cuts into{" "}
            <span className="font-serif font-normal italic">high-retention</span> Reels.
          </h1>
          <p className="text-sm leading-relaxed text-[#8A8A93]">
            Create your creator account in 15 seconds. Audit your videos free for{" "}
            {publicSettings.trialDays} days — then continue for ₹
            {publicSettings.monthlyPriceInr}/month with UPI, Cards, or NetBanking.
          </p>
          <ul className="space-y-3 text-sm text-[#D4D4DC]">
            {[
              "Instant 0–3s Hook & Swipe-Risk Diagnosis",
              "Real Dead-Air Silence & Cut-Pacing Detection",
              "3 Rewritten Hinglish/English Viral Hooks",
              "Instagram Reels & YouTube Shorts Safe-Zone HUD",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-[11px] text-[#63636C]">
          BUILT FOR CREATORS, EDITORS &amp; GROWTH STUDIOS ACROSS INDIA.
        </p>
      </div>

      {/* Right Signup Form */}
      <div className="flex items-center justify-center p-6 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-7 shadow-2xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-[#F5F5F2]">
              Start Your {publicSettings.trialDays}-Day Free Trial
            </h2>
            <p className="mt-1 text-xs text-[#8A8A93]">
              No card required today. ₹{publicSettings.monthlyPriceInr}/mo after trial ends.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-white/[0.08] bg-[#060607] px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder-[#52525B] transition focus:border-white/30 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/[0.08] bg-[#060607] px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder-[#52525B] transition focus:border-white/30 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-white/[0.08] bg-[#060607] px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder-[#52525B] transition focus:border-white/30 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F2] py-3 text-sm font-bold text-[#060607] transition hover:bg-white disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              <span>
                {busy
                  ? "Creating Account..."
                  : `Create Free Account (${publicSettings.trialDays}-Day Trial)`}
              </span>
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#8A8A93]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#F5F5F2] underline decoration-[#FF5A1F]/70 underline-offset-4 hover:text-white"
            >
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
