"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import BrandMark from "@/components/BrandMark";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get("next");
  const { publicSettings, refreshAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid credentials.");
      await refreshAuth();
      if (nextPath) {
        router.push(nextPath);
      } else if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/studio");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#060607] text-[#F5F5F2] lg:grid-cols-12">
      <div className="bg-studio-grid hidden flex-col justify-between border-r border-white/[0.08] bg-[#0B0B0E] p-10 lg:col-span-5 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark />
          <span className="text-lg font-bold tracking-tight text-[#F5F5F2]">
            {publicSettings.siteName}
          </span>
        </Link>

        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF5A1F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A1F]" />
            CREATOR EDITING BAY
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-4xl">
            Welcome back to your{" "}
            <span className="font-serif font-normal italic">editing suite.</span>
          </h1>
          <p className="text-sm leading-relaxed text-[#8A8A93]">
            Sign in to upload new Reels &amp; YouTube videos, inspect your saved retention
            dashboards, or manage your subscription &amp; invoices.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#060607] p-4 font-mono text-[11px] uppercase tracking-wider text-[#8A8A93]">
          <div className="flex items-center gap-2 font-bold text-[#F5F5F2]">
            <ShieldCheck className="h-4 w-4 text-[#FF5A1F]" />
            <span>Creator Workspace Security</span>
          </div>
          <p className="mt-2 text-[10px] text-[#63636C]">
            ENCRYPTED SESSIONS · CLOUD AUDIT HISTORY · BUILT FOR CREATORS
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-7 shadow-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[#F5F5F2]">
            Log In to {publicSettings.siteName}
          </h2>
          <p className="mt-1 text-xs text-[#8A8A93]">
            Enter your email &amp; password to open your dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
                Email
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
              <span>{busy ? "Signing In..." : "Sign In"}</span>
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#8A8A93]">
            New to {publicSettings.siteName}?{" "}
            <Link href="/signup" className="font-semibold text-[#F5F5F2] underline decoration-[#FF5A1F]/70 underline-offset-4 hover:text-white">
              Start {publicSettings.trialDays}-Day Free Trial
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060607]" />}>
      <LoginForm />
    </Suspense>
  );
}
