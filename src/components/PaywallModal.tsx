"use client";

import { useState } from "react";
import { Check, CreditCard, Crown, Loader2, ShieldCheck, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import OfferCountdownBanner from "./OfferCountdownBanner";

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  onUpgraded?: () => void;
  defaultPlan?: "starter" | "pro";
}

interface RazorpayWindow extends Window {
  Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as RazorpayWindow).Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaywallModal({
  open,
  onClose,
  onUpgraded,
  defaultPlan = "pro",
}: PaywallModalProps) {
  const { publicSettings, refreshAuth } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "pro">(defaultPlan);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandboxOrder, setSandboxOrder] = useState<{
    orderId: string;
    amountInr: number;
    planName: string;
  } | null>(null);

  if (!open) return null;

  const activePrice =
    selectedPlan === "pro" ? publicSettings.proPriceInr : publicSettings.starterPriceInr;

  const startCheckout = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/billing/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: selectedPlan }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to initiate payment checkout.");
      }

      if (data.mode === "sandbox") {
        setSandboxOrder({
          orderId: data.orderId,
          amountInr: data.amountInr,
          planName: data.planName,
        });
        setBusy(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      const Rzp = (window as RazorpayWindow).Razorpay;
      if (!loaded || !Rzp) {
        throw new Error("Failed to load secure checkout SDK.");
      }

      const rzp = new Rzp({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: publicSettings.siteName,
        description: data.planName,
        order_id: data.orderId,
        prefill: data.user,
        theme: { color: "#FF5A1F" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setBusy(true);
          try {
            const vRes = await fetch("/api/billing/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const vData = await vRes.json();
            if (!vRes.ok) throw new Error(vData.error || "Verification failed.");
            await refreshAuth();
            onUpgraded?.();
            onClose();
          } catch (vErr) {
            setError(vErr instanceof Error ? vErr.message : "Payment verification failed.");
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setBusy(false);
    }
  };

  const confirmSandbox = async () => {
    if (!sandboxOrder) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: sandboxOrder.orderId,
          sandbox: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout confirmation failed.");
      setSandboxOrder(null);
      await refreshAuth();
      onUpgraded?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#0D0D10] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF5A1F]/40 bg-[#FF5A1F]/15 text-[#FF5A1F]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F5F5F2]">
                Upgrade to {publicSettings.siteName} Pro
              </h2>
              <p className="text-xs text-[#8A8A93]">
                Unlock unlimited monthly Reel &amp; YouTube AI audits
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSandboxOrder(null);
              onClose();
            }}
            className="rounded-lg p-1 text-[#8A8A93] hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sandboxOrder ? (
          <div className="mt-5 space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Checkout Preview Mode
            </div>
            <p className="text-xs leading-relaxed text-[#D4D4DC]">
              Live payment gateway is not enabled yet, so we created a preview order (
              <span className="font-mono">{sandboxOrder.orderId}</span>) for{" "}
              <strong>₹{sandboxOrder.amountInr}/month</strong>. Confirm below to activate Pro in preview mode.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={confirmSandbox}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>Confirm ₹{sandboxOrder.amountInr} Activation</span>
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4">
              <OfferCountdownBanner compact />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                {
                  id: "starter" as const,
                  name: "Starter",
                  price: publicSettings.starterPriceInr,
                  desc: "Video Hook & Retention Audit",
                },
                {
                  id: "pro" as const,
                  name: "Pro",
                  price: publicSettings.proPriceInr,
                  desc: "+ Viral Titles, Desc & PDF",
                },
              ].map((pl) => {
                const active = selectedPlan === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setSelectedPlan(pl.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-[#FF5A1F] bg-[#FF5A1F]/15"
                        : "border-white/[0.08] bg-[#060607] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#F5F5F2]">
                        {pl.name}
                      </span>
                      {pl.id === "pro" && (
                        <span className="rounded bg-[#FF5A1F] px-1.5 py-0.5 font-mono text-[9px] font-bold text-black">
                          EXTRA
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-mono text-lg font-bold text-white">₹{pl.price}</span>
                      <span className="font-mono text-[11px] text-zinc-500 line-through">₹{pl.price * 10}</span>
                      <span className="font-mono text-[10px] text-[#8A8A93]">/mo</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#8A8A93]">{pl.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 rounded-xl border border-white/[0.08] bg-[#060607] p-4">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-bold text-[#F5F5F2]">
                    ₹{activePrice}
                  </span>
                  <span className="font-mono text-xs text-zinc-500 line-through">
                    ₹{activePrice * 10}
                  </span>
                  <span className="font-mono text-xs text-[#8A8A93]">/ month</span>
                </div>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  Instant Activation
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-[#B4B4BC]">
                {(selectedPlan === "pro"
                  ? [
                      "Unlimited Reel, Shorts & YouTube AI Audits (Up to 2 GB)",
                      "3 AI-Rewritten Hinglish & English Viral Hooks",
                      "1-Click Viral Title, Description & SEO Tags Generator",
                      "1-Click Client PDF Reports + Safe-Zone HUD",
                    ]
                  : [
                      "Full Reel, Shorts & YouTube Retention Audit (Up to 2 GB)",
                      "0–3s Hook Diagnosis & Timestamped Cut Plan",
                      "9:16 Safe-Zone HUD Overlay & Cloud History",
                      "Upgrade to Pro anytime for Viral SEO & PDF Export",
                    ]
                ).map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={startCheckout}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F2] py-3 text-sm font-bold text-[#060607] transition hover:bg-white disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              <span>
                {publicSettings.razorpayConfigured
                  ? `Pay ₹${activePrice} Now (UPI / Card / NetBanking)`
                  : `Activate ${selectedPlan === "pro" ? "Pro" : "Starter"} ₹${activePrice}/mo`}
              </span>
            </button>

            <div className="mt-3 flex items-center justify-center gap-1.5 font-mono text-[10px] text-[#63636C]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>256-BIT ENCRYPTED CHECKOUT • CANCEL ANYTIME</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
