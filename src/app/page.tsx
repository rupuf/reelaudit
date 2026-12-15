"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Layers,
  Scissors,
  Sparkles,
  Volume2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import HeroStudioDemo from "@/components/HeroStudioDemo";
import { useAuth } from "@/components/AuthProvider";
import {
  BlurFade,
  NumberTicker,
  SpecMarquee,
  SpotlightCard,
} from "@/components/motion/StudioMotion";
import BrandMark from "@/components/BrandMark";

const FAQS = [
  {
    q: "What is included in Starter (₹299/mo) vs Pro (₹499/mo)?",
    a: "Starter gives you full video retention & hook audits (up to 2 GB files), audio & frame telemetry, 9:16 Safe-Zone HUD, and timestamped cut plans. Pro (₹499/mo) unlocks extra growth features: 1-Click Viral Title/Description/Tags Generator, 3 AI-Rewritten Hinglish/English Hooks, and Client PDF Export.",
  },
  {
    q: "Does ReelAudit actually inspect my video & audio tracks?",
    a: "Yes. ReelAudit's audio, frame, and vision engine measures real silences (>= 0.75s), cut cadence, loudness balance, brightness, safe-zone clutter, and listens to your spoken Hinglish/English hook frame by frame.",
  },
  {
    q: "Which formats and creator platforms are supported?",
    a: "Upload MP4, MOV, or WEBM files for Instagram Reels (9:16), YouTube Shorts (9:16), or long-form YouTube videos (16:9).",
  },
  {
    q: "How can I pay after my trial ends?",
    a: "Pay securely in seconds with Google Pay, PhonePe, Paytm UPI, Credit/Debit Cards, or NetBanking.",
  },
];

const HOOK_COMPARE = {
  before: {
    label: "RAW OPENING · 00:00 — 00:03",
    score: "38/100 HOLD",
    script:
      '"Hey guys, welcome back to my channel. Aaj ke video mein hum AI tools ke baare mein baat karenge..."',
    note: "1.1s breath pause + generic greeting causes 44% cold swipe-away.",
  },
  after: {
    label: "REWRITTEN HOOK · 00:00 — 00:03",
    score: "92/100 HOLD",
    script:
      '"Yeh 3 free AI websites abhi save karo — warna 2026 mein editing pe 5x zyada time waste karoge."',
    note: "Zero dead air, direct utility tension, +31% 3-second hold lift.",
  },
};

const CUT_MARKERS = [
  { tc: "00:00.0", action: "Ripple-trim 1.1s dead breath before Frame 0", tag: "CRITICAL" },
  { tc: "00:04.2", action: "Apply 108% punch-in + whoosh SFX on hold", tag: "PACE" },
  { tc: "00:09.5", action: "Lift caption +140px above Reels description box", tag: "SAFE-ZONE" },
  { tc: "00:16.8", action: "Trim outro tail to create seamless loop ending", tag: "LOOP" },
];

export default function LandingPage() {
  const { user, publicSettings } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [hookTab, setHookTab] = useState<"after" | "before">("after");
  const [hudTab, setHudTab] = useState<"IG Reels" | "YT Shorts">("IG Reels");

  return (
    <div className="relative min-h-screen bg-[#060607] text-[#F5F5F2]">
      <div className="studio-grain pointer-events-none fixed inset-0 z-50 opacity-50" />
      <Navbar />

      {/* HERO: Editorial Typography + Live NLE Workbench */}
      <section className="relative overflow-hidden border-b border-white/[0.08] pb-20 pt-14 sm:pt-20">
        <div className="bg-studio-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_80%)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <BlurFade delay={0.02}>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0D0D10] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#B4B4BC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A1F]" />
                <span>Post-Production Retention &amp; Hook Diagnostic Suite</span>
              </div>
            </BlurFade>

            <BlurFade delay={0.08}>
              <h1 className="mt-6 text-4xl font-extrabold tracking-[-0.03em] text-[#F5F5F2] sm:text-6xl lg:text-[66px] lg:leading-[1.03]">
                Know the exact second viewers{" "}
                <span className="font-serif text-[1.08em] font-normal italic text-[#F5F5F2]">
                  swipe away
                </span>{" "}
                — before you post.
              </h1>
            </BlurFade>

            <BlurFade delay={0.14}>
              <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#8A8A93] sm:text-base">
                Built like a real editing bay for creators. Upload any Reel, Short, or YouTube
                cut to detect dead-air pauses, pacing drops, and UI caption clashes — plus{" "}
                <span className="text-[#F5F5F2]">Hinglish &amp; English hook rewrites</span> in
                seconds.
              </p>
            </BlurFade>

            <BlurFade delay={0.2}>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={user ? "/studio" : "/signup"}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F5F5F2] px-6 py-3.5 text-sm font-bold text-[#060607] shadow-lg shadow-white/[0.06] transition hover:bg-white"
                >
                  <span>
                    {user
                      ? "Open Studio Workbench"
                      : `Get Started — ₹${publicSettings.starterPriceInr}/mo`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0D0D10] px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#F5F5F2] transition hover:border-white/30 hover:bg-white/[0.06]"
                >
                  <span>Pro Plan · ₹{publicSettings.proPriceInr}/mo</span>
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[11px] text-[#8A8A93]">
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  UP TO 2 GB VIDEO UPLOADS
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  INSTANT ACTIVATION
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  UPI, CARDS &amp; NETBANKING
                </span>
              </div>
            </BlurFade>
          </div>

          {/* Interactive Post-Production Console */}
          <BlurFade delay={0.26} className="mt-12">
            <HeroStudioDemo />
          </BlurFade>
        </div>
      </section>

      {/* REAL SPEC MARQUEE */}
      <SpecMarquee />

      {/* ASYMMETRIC BENTO CAPABILITIES */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <BlurFade>
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF5A1F]">
                01 / STUDIO DIAGNOSTICS
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-4xl">
                Every retention leak,{" "}
                <span className="font-serif font-normal italic">pinpointed on timeline.</span>
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#8A8A93] sm:text-sm">
              No vague motivational tips. Inspect signal-level silences, exact frame holds, safe-zone
              collisions, and ready-to-speak hook rewrites.
            </p>
          </div>
        </BlurFade>

        <div className="mt-8 grid gap-5 lg:grid-cols-12">
          {/* Card 1 (7 Cols): Interactive Before / After Hook Rewriter */}
          <BlurFade delay={0.05} className="lg:col-span-7">
            <SpotlightCard className="h-full p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#15151A]">
                    <Sparkles className="h-4 w-4 text-[#FF5A1F]" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#F5F5F2]">
                      0–3s Hook Audit &amp; Rewriter
                    </h3>
                    <p className="font-mono text-[10px] text-[#8A8A93]">
                      HINGLISH &amp; ENGLISH OPENING OPTIONS
                    </p>
                  </div>
                </div>

                <div className="inline-flex rounded-lg border border-white/10 bg-[#060607] p-0.5 font-mono text-[11px]">
                  {(["before", "after"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setHookTab(tab)}
                      className={`rounded-md px-3 py-1 uppercase transition ${
                        hookTab === tab
                          ? tab === "after"
                            ? "bg-emerald-500/20 font-bold text-emerald-300"
                            : "bg-[#FF5A1F]/20 font-bold text-[#FF8A61]"
                          : "text-[#8A8A93] hover:text-white"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#060607] p-4 sm:p-5">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#8A8A93]">{HOOK_COMPARE[hookTab].label}</span>
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      hookTab === "after"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-[#FF5A1F]/15 text-[#FF8A61]"
                    }`}
                  >
                    {HOOK_COMPARE[hookTab].score}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={hookTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="mt-3"
                  >
                    <p className="text-sm font-medium leading-relaxed text-[#F5F5F2] sm:text-base">
                      {HOOK_COMPARE[hookTab].script}
                    </p>
                    <p className="mt-3 border-t border-white/[0.06] pt-2.5 font-mono text-[11px] text-[#8A8A93]">
                      {HOOK_COMPARE[hookTab].note}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </SpotlightCard>
          </BlurFade>

          {/* Card 2 (5 Cols): Audio Dead-Air & Loudness */}
          <BlurFade delay={0.1} className="lg:col-span-5">
            <SpotlightCard className="flex h-full flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#15151A]">
                      <Volume2 className="h-4 w-4 text-[#F5F5F2]" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#F5F5F2]">
                        Dead-Air &amp; Loudness Scan
                      </h3>
                      <p className="font-mono text-[10px] text-[#8A8A93]">
                        AUDIO &amp; SIGNAL TELEMETRY
                      </p>
                    </div>
                  </div>
                  <span className="rounded border border-[#FF5A1F]/40 bg-[#FF5A1F]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF8A61]">
                    ≥0.75s GAP
                  </span>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#8A8A93]">
                  Detects unspoken gaps, breath pauses, and quiet tails automatically — scoring
                  broadcast loudness so viewers never mute or swipe away.
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#060607] p-4">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#8A8A93]">
                  <span>AUDIO SPECTRUM</span>
                  <span className="text-emerald-400">-14.1 LUFS TARGET</span>
                </div>
                <div className="flex h-12 items-end gap-1">
                  {[12, 10, 8, 65, 88, 74, 92, 82, 42, 14, 10, 76, 94, 86, 62, 84, 90, 70, 58].map(
                    (val, idx) => (
                      <div
                        key={idx}
                        style={{ height: `${val}%` }}
                        className={`flex-1 rounded-t-sm ${
                          val < 18 ? "bg-[#FF5A1F]" : "bg-[#F5F5F2]/80"
                        }`}
                      />
                    )
                  )}
                </div>
              </div>
            </SpotlightCard>
          </BlurFade>

          {/* Card 3 (5 Cols): 9:16 Safe-Zone Mask */}
          <BlurFade delay={0.14} className="lg:col-span-5">
            <SpotlightCard className="flex h-full flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#15151A]">
                      <Layers className="h-4 w-4 text-[#F5F5F2]" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#F5F5F2]">
                        9:16 Safe-Zone HUD
                      </h3>
                      <p className="font-mono text-[10px] text-[#8A8A93]">
                        CAPTION EXCLUSION CHECK
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex rounded-md border border-white/10 bg-[#060607] p-0.5 font-mono text-[10px]">
                    {(["IG Reels", "YT Shorts"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setHudTab(m)}
                        className={`rounded px-2 py-0.5 transition ${
                          hudTab === m
                            ? "bg-[#F5F5F2] font-bold text-[#060607]"
                            : "text-[#8A8A93]"
                        }`}
                      >
                        {m === "IG Reels" ? "Reels" : "Shorts"}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#8A8A93]">
                  Simulate exact {hudTab} UI buttons and caption bars directly over your exported
                  video before publishing.
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-dashed border-white/20 bg-[#060607] p-3.5 font-mono text-[10px]">
                <div className="flex items-center justify-between text-emerald-400">
                  <span>TOP MARGIN · 210PX CLEAR</span>
                  <span>OK</span>
                </div>
                <div className="my-3 border-y border-white/[0.06] py-2 text-center text-xs font-sans font-bold text-[#F5F5F2]">
                  CENTER SAFE SUBTITLE ZONE
                </div>
                <div className="flex items-center justify-between text-[#FF8A61]">
                  <span>BOTTOM {hudTab.toUpperCase()} BAR · 310PX</span>
                  <span>AVOID TEXT</span>
                </div>
              </div>
            </SpotlightCard>
          </BlurFade>

          {/* Card 4 (7 Cols): Timestamped Cut Plan & Export */}
          <BlurFade delay={0.18} className="lg:col-span-7">
            <SpotlightCard className="flex h-full flex-col justify-between p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#15151A]">
                    <Scissors className="h-4 w-4 text-[#FF5A1F]" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#F5F5F2]">
                      Timestamped Cut Plan &amp; Client PDF
                    </h3>
                    <p className="font-mono text-[10px] text-[#8A8A93]">
                      1-CLICK PLAYER SCRUB + PRINTABLE REPORT
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#060607] px-2.5 py-1 font-mono text-[10px] text-[#B4B4BC]">
                  <FileText className="h-3 w-3" />
                  EXPORT PDF
                </span>
              </div>

              <div className="mt-5 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#060607]">
                {CUT_MARKERS.map((m) => (
                  <div
                    key={m.tc}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded border border-white/10 bg-[#111115] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F5F5F2]">
                        {m.tc}
                      </span>
                      <span className="text-[#D4D4DC]">{m.action}</span>
                    </div>
                    <span className="hidden rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#8A8A93] sm:inline-block">
                      {m.tag}
                    </span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </BlurFade>
        </div>
      </section>

      {/* 3-STEP WORKFLOW + BENCHMARK STATS */}
      <section
        id="workflow"
        className="border-y border-white/[0.08] bg-[#09090C] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <BlurFade>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF5A1F]">
                  02 / PIPELINE
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-4xl">
                  From raw cut to upload-ready{" "}
                  <span className="font-serif font-normal italic">in three steps.</span>
                </h2>
              </div>
              <div className="flex items-center gap-8 font-mono">
                <div>
                  <div className="text-2xl font-bold text-[#F5F5F2]">
                    <NumberTicker value={0.75} decimals={2} suffix="s" />
                  </div>
                  <div className="text-[10px] text-[#8A8A93]">SILENCE THRESHOLD</div>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div>
                  <div className="text-2xl font-bold text-[#F5F5F2]">
                    <NumberTicker value={60} suffix=" fps" />
                  </div>
                  <div className="text-[10px] text-[#8A8A93]">FRAME PRECISION</div>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div>
                  <div className="text-2xl font-bold text-[#FF5A1F]">
                    <NumberTicker value={3} suffix="x" />
                  </div>
                  <div className="text-[10px] text-[#8A8A93]">HOOK REWRITES</div>
                </div>
              </div>
            </div>
          </BlurFade>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Drop Your Reel or Video",
                desc: "Upload MP4/MOV directly inside Studio. Choose Instagram Reels, YouTube Shorts, or YouTube and select your niche.",
              },
              {
                step: "02",
                title: "Dual-Engine Deep Audit",
                desc: "ReelAudit measures silences, loudness, and scene cuts while our AI vision & speech engine scores your opening hook and pacing.",
              },
              {
                step: "03",
                title: "Apply Cut Plan & Export",
                desc: "Scrub mistake markers right on the player, copy rewritten Hinglish/English hooks, verify 9:16 safe zones, and export PDF.",
              },
            ].map((item, idx) => (
              <BlurFade key={item.step} delay={idx * 0.08}>
                <SpotlightCard className="h-full p-7">
                  <div className="font-serif text-4xl italic text-[#FF5A1F]">{item.step}</div>
                  <h3 className="mt-4 text-lg font-bold text-[#F5F5F2]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#8A8A93] sm:text-sm">
                    {item.desc}
                  </p>
                </SpotlightCard>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL PRICING */}
      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <BlurFade>
          <div className="text-center">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF5A1F]">
              03 / MEMBERSHIP
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-5xl">
              Starter ₹{publicSettings.starterPriceInr}/mo.{" "}
              <span className="font-serif font-normal italic">Pro ₹{publicSettings.proPriceInr}/mo.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#8A8A93]">
              Instant activation with UPI, Cards, or NetBanking. Upgrade to Pro for extra AI viral titles, descriptions &amp; PDF exports.
            </p>
          </div>
        </BlurFade>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <BlurFade delay={0.05}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0D0D10] p-7">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A8A93]">
                  STARTER PLAN
                </span>
                <h3 className="mt-2 text-xl font-bold text-[#F5F5F2]">
                  {publicSettings.siteName} Starter
                </h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-bold text-[#F5F5F2]">
                    ₹{publicSettings.starterPriceInr}
                  </span>
                  <span className="font-mono text-xs text-[#8A8A93]">
                    / month
                  </span>
                </div>
                <ul className="mt-6 space-y-2.5 text-xs text-[#B4B4BC]">
                  {[
                    "Full Video Hook & Retention Audits (Up to 2 GB)",
                    "Audio Dead-Air & Scene-Cut Telemetry",
                    "9:16 Safe-Zone HUD Overlay & Cut Plan",
                    "Cloud Audit History Dashboard",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={user ? "/billing" : "/signup"}
                className="mt-7 block w-full rounded-xl border border-white/15 bg-white/[0.05] py-3 text-center text-xs font-bold text-[#F5F5F2] transition hover:bg-white/[0.1]"
              >
                {user ? `Get Starter — ₹${publicSettings.starterPriceInr}/mo` : `Subscribe Starter — ₹${publicSettings.starterPriceInr}/mo`}
              </Link>
            </div>
          </BlurFade>

          <BlurFade delay={0.1}>
            <div className="relative flex h-full flex-col justify-between rounded-2xl border border-[#FF5A1F]/40 bg-[#0F0F13] p-7 shadow-[0_20px_80px_rgba(255,90,31,0.08)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                    PRO PLAN
                  </span>
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    EXTRA FEATURES
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-[#F5F5F2]">
                  {publicSettings.siteName} Pro Monthly
                </h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-bold text-[#F5F5F2]">
                    ₹{publicSettings.proPriceInr}
                  </span>
                  <span className="font-mono text-xs text-[#8A8A93]">/ month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-xs text-[#D4D4DC]">
                  {[
                    "Everything in Starter (Unlimited Audits up to 2 GB)",
                    "1-Click Viral Title, Description & SEO Tags Generator",
                    "3 AI-Rewritten Spoken Hooks (Hinglish & English)",
                    "1-Click Export Print/PDF Client Reports",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={user ? "/billing" : "/signup"}
                className="mt-7 block w-full rounded-xl bg-[#F5F5F2] py-3 text-center text-xs font-bold text-[#060607] transition hover:bg-white"
              >
                {user
                  ? `Upgrade Pro — ₹${publicSettings.proPriceInr}/mo`
                  : `Get Pro — ₹${publicSettings.proPriceInr}/mo →`}
              </Link>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight text-[#F5F5F2]">
          Frequently Asked{" "}
          <span className="font-serif font-normal italic">Questions</span>
        </h2>
        <div className="mt-7 space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0D10]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[#F5F5F2]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8A8A93] transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#FF5A1F]" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                    >
                      <div className="border-t border-white/[0.06] px-5 py-3.5 text-xs leading-relaxed text-[#8A8A93]">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ARCHITECTURAL FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#060607] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#8A8A93] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-semibold text-[#F5F5F2]">{publicSettings.siteName}</span>
            <span className="font-mono text-[11px]">· Post-Production Retention Suite</span>
          </div>
          <div className="flex items-center gap-6 font-mono text-[11px]">
            <Link href="/pricing" className="hover:text-[#F5F5F2]">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-[#F5F5F2]">
              Login
            </Link>
            <Link href="/signup" className="hover:text-[#F5F5F2]">
              Free Trial
            </Link>
            <a href={`mailto:${publicSettings.supportEmail}`} className="hover:text-[#F5F5F2]">
              {publicSettings.supportEmail}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
