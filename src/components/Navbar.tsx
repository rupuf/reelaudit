"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  Clock,
  CreditCard,
  Crown,
  KeyRound,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import BrandMark from "./BrandMark";

interface NavbarProps {
  onOpenApiKey?: () => void;
}

export default function Navbar({ onOpenApiKey }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, access, publicSettings, language, setLanguage, apiKey, logout } = useAuth();

  const hasGemini = Boolean(apiKey || publicSettings.geminiConfigured);

  const authNav = [
    { href: "/studio", label: "Studio", icon: Activity },
    { href: "/history", label: "History", icon: Clock },
    { href: "/billing", label: "Billing", icon: CreditCard },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="no-print sticky top-0 z-40">
      {publicSettings.announcementBanner && (
        <div className="border-b border-white/[0.08] bg-[#0B0B0E] px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-[#B4B4BC]">
          <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF5A1F] align-middle" />
          <span>{publicSettings.announcementBanner}</span>
          {!user && (
            <Link
              href="/signup"
              className="ml-2.5 font-semibold text-[#F5F5F2] underline decoration-[#FF5A1F]/70 underline-offset-4 hover:text-white"
            >
              Start Free Trial →
            </Link>
          )}
        </div>
      )}

      <header className="border-b border-white/[0.08] bg-[#060607]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <BrandMark />
            <div className="flex items-center gap-2">
              <span className="text-[17px] font-bold tracking-tight text-[#F5F5F2]">
                {publicSettings.siteName}
              </span>
              <span className="hidden rounded border border-white/10 bg-[#111115] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8A8A93] sm:inline-block">
                SUITE
              </span>
            </div>
          </Link>

          {user ? (
            <nav className="relative flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0D0D10] p-1">
              {authNav.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      active ? "text-[#F5F5F2]" : "text-[#8A8A93] hover:text-[#F5F5F2]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-lg border border-white/10 bg-white/[0.08]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{label}</span>
                  </Link>
                );
              })}

              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    pathname === "/admin"
                      ? "text-[#F5F5F2]"
                      : "text-[#FF8A61] hover:text-[#FF5A1F]"
                  }`}
                >
                  {pathname === "/admin" && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg border border-[#FF5A1F]/40 bg-[#FF5A1F]/20"
                    />
                  )}
                  <ShieldCheck className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">Admin</span>
                </Link>
              )}
            </nav>
          ) : (
            <nav className="hidden items-center gap-7 text-xs font-medium tracking-wide text-[#8A8A93] md:flex">
              <Link href="/#features" className="transition hover:text-[#F5F5F2]">
                Capabilities
              </Link>
              <Link href="/#workflow" className="transition hover:text-[#F5F5F2]">
                Pipeline
              </Link>
              <Link href="/pricing" className="transition hover:text-[#F5F5F2]">
                Pricing
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-2">
            <div
              className="hidden items-center rounded-lg border border-white/[0.08] bg-[#0D0D10] p-0.5 font-mono text-[11px] sm:flex"
              title="Report & AI Rewrite Language"
            >
              {(["Hinglish", "English"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    language === lang
                      ? "bg-[#F5F5F2] font-bold text-[#060607]"
                      : "text-[#8A8A93] hover:text-[#F5F5F2]"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {user ? (
              <>
                {access && (
                  <Link
                    href="/billing"
                    className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold sm:inline-flex ${
                      access.status === "admin" || access.status === "pro"
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                        : access.status === "trial"
                          ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
                          : "border-rose-500/35 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>
                      {access.status === "admin"
                        ? "ADMIN"
                        : access.status === "pro"
                          ? `PRO · ${access.daysLeft}D`
                          : access.status === "trial"
                            ? `TRIAL ${access.daysLeft}D (${access.auditsUsed}/${access.trialLimit})`
                            : "EXPIRED"}
                    </span>
                  </Link>
                )}

                {onOpenApiKey && user.role === "admin" && (
                  <button
                    type="button"
                    onClick={onOpenApiKey}
                    className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold md:inline-flex ${
                      hasGemini
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-white/10 bg-[#0D0D10] text-[#8A8A93] hover:text-[#F5F5F2]"
                    }`}
                    title="Admin AI Engine Settings"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>{hasGemini ? "AI ENGINE" : "API KEY"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D0D10] px-2.5 py-1.5 text-xs font-medium text-[#B4B4BC] transition hover:border-white/20 hover:text-white"
                  title={`Log out (${user.email})`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg border border-white/10 bg-[#0D0D10] px-3.5 py-1.5 text-xs font-semibold text-[#F5F5F2] transition hover:border-white/25 hover:bg-white/[0.06] sm:text-sm"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-[#F5F5F2] px-3.5 py-1.5 text-xs font-bold text-[#060607] transition hover:bg-white sm:text-sm"
                >
                  Start {publicSettings.trialDays}-Day Trial
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
