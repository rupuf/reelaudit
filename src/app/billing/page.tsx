"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Crown, Loader2, Receipt, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import PaywallModal from "@/components/PaywallModal";
import OfferCountdownBanner from "@/components/OfferCountdownBanner";
import { useAuth } from "@/components/AuthProvider";
import { PaymentRecord } from "@/types/audit";

export default function BillingPage() {
  const router = useRouter();
  const { user, access, publicSettings, loading } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payModal, setPayModal] = useState(false);

  const loadPayments = () => {
    fetch("/api/billing/payments")
      .then((r) => (r.ok ? r.json() : { payments: [] }))
      .then((d) => setPayments(d.payments || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?next=/billing");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (user) loadPayments();
  }, [user]);

  if (loading || !user || !access) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060607]">
        <Loader2 className="h-7 w-7 animate-spin text-[#FF5A1F]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060607] text-[#F5F5F2]">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F5F2]">
            Subscription &amp; Billing
          </h1>
          <p className="mt-1 text-xs text-[#8A8A93]">
            Manage your Starter (₹{publicSettings.starterPriceInr}/mo) or Pro (₹{publicSettings.proPriceInr}/mo) subscription &amp; invoices.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          {/* Current Status Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-6 md:col-span-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Current Plan Status
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-[11px] font-bold uppercase ${
                    access.status === "admin" || access.status === "pro"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : access.status === "starter"
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {access.status}
                </span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-white">
                {access.status === "admin"
                  ? "Enterprise Admin Account"
                  : access.status === "pro"
                    ? `${publicSettings.siteName} Pro Active`
                    : access.status === "starter"
                      ? `${publicSettings.siteName} Starter Active`
                      : "No Active Subscription"}
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                {access.status === "pro"
                  ? `Your Pro plan is active with ${access.daysLeft} days (${access.hoursLeft}h) remaining. Viral SEO Generator, 3 Hook Rewrites & PDF Export unlocked.`
                  : access.status === "starter"
                    ? `Your Starter plan is active (${access.daysLeft}d left). Upgrade to Pro (₹${publicSettings.proPriceInr}/mo) to unlock Viral Title/Description Generator & PDF Export.`
                    : access.status === "admin"
                      ? "Unlimited platform access enabled."
                      : `Subscribe to Starter (₹${publicSettings.starterPriceInr}/mo) or Pro (₹${publicSettings.proPriceInr}/mo) to start auditing videos.`}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#060607] p-3.5 text-xs">
              <div>
                <div className="text-[#8A8A93]">Account Email</div>
                <div className="mt-0.5 font-semibold text-[#F5F5F2]">{user.email}</div>
              </div>
              <div>
                <div className="text-[#8A8A93]">Total Audits Completed</div>
                <div className="mt-0.5 font-semibold text-[#F5F5F2]">{user.auditsCount}</div>
              </div>
            </div>
          </div>

          {/* Upgrade / Renew Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#FF5A1F]/40 bg-[#0F0F13] p-6 md:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-[#FF5A1F]">
                <Crown className="h-5 w-5" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  {publicSettings.siteName} PRO
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-[#F5F5F2]">₹{publicSettings.proPriceInr}</span>
                <span className="font-mono text-xs text-zinc-500 line-through">₹{publicSettings.proPriceInr * 10}</span>
                <span className="rounded bg-[#FF5A1F]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF5A1F]">
                  90% OFF
                </span>
                <span className="font-mono text-xs text-[#8A8A93]">/ 30 days (Starter ₹{publicSettings.starterPriceInr})</span>
              </div>
              <div className="mt-3">
                <OfferCountdownBanner compact />
              </div>
              <ul className="mt-4 space-y-2 text-xs text-[#D4D4DC]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Unlimited monthly video audits (up to 2 GB)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Viral Title, Description &amp; 3 Hook Rewrites</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Instant UPI, Cards &amp; NetBanking</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setPayModal(true)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F2] py-3 text-xs font-bold text-[#060607] transition hover:bg-white"
            >
              <CreditCard className="h-4 w-4" />
              <span>
                {access.status === "pro"
                  ? `Extend Pro +30 Days (₹${publicSettings.proPriceInr})`
                  : `Choose Starter (₹${publicSettings.starterPriceInr}) or Pro (₹${publicSettings.proPriceInr})`}
              </span>
            </button>
          </div>
        </div>

        {/* Payment History Table */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#F5F5F2]">
              <Receipt className="h-4 w-4 text-[#FF5A1F]" />
              <span>Payment &amp; Invoice History</span>
            </h3>
            <span className="flex items-center gap-1 font-mono text-[11px] text-[#8A8A93]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Encrypted Checkout
            </span>
          </div>

          {payments.length === 0 ? (
            <p className="mt-6 text-center text-xs text-zinc-500">
              No payments recorded yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Plan</th>
                    <th className="py-2 pr-3">Order ID</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 text-zinc-400">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-white">{p.planName}</td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-zinc-400">
                        {p.razorpayOrderId}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-zinc-200">₹{p.amountInr}</td>
                      <td className="py-2.5 pr-3 uppercase text-zinc-400">{p.mode}</td>
                      <td className="py-2.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === "paid"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : p.status === "failed"
                                ? "bg-rose-500/15 text-rose-300"
                                : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <PaywallModal
        open={payModal}
        onClose={() => setPayModal(false)}
        onUpgraded={loadPayments}
      />
    </div>
  );
}
