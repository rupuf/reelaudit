"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Heart,
  Layers,
  MessageCircle,
  Pause,
  Play,
  Scissors,
  Share2,
  Sparkles,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { BorderBeam } from "@/components/motion/StudioMotion";

const TOTAL_SECONDS = 18;

interface IssuePin {
  id: string;
  timeSec: number;
  timecode: string;
  severity: "critical" | "warning" | "ok";
  label: string;
  track: string;
  diagnosis: string;
  fixAction: string;
  impact: string;
}

const ISSUE_PINS: IssuePin[] = [
  {
    id: "silence",
    timeSec: 0.4,
    timecode: "00:00.0",
    severity: "critical",
    label: "1.1s Dead Silence",
    track: "A1 AUDIO",
    diagnosis: "Pre-speech breath silence drops 24% of cold Reel scrollers before frame 30.",
    fixAction: "Ripple-trim 0.00s–1.10s and snap spoken hook directly onto Frame 0.",
    impact: "+19% 3s Hold",
  },
  {
    id: "hold",
    timeSec: 4.5,
    timecode: "00:04.2",
    severity: "warning",
    label: "Static Frame Hold",
    track: "V1 VIDEO",
    diagnosis: "3.4s unchanged A-roll angle triggers mid-reel attention dip on 9:16 feeds.",
    fixAction: "Insert a 108% punch-in crop + whip SFX or B-roll UI overlay at 04:02.",
    impact: "+12% Avg Watch",
  },
  {
    id: "safezone",
    timeSec: 9.8,
    timecode: "00:09.5",
    severity: "critical",
    label: "IG Caption Clash",
    track: "HUD MASK",
    diagnosis: "Key CTA subtitle lands inside the bottom 280px Reels caption & audio bar.",
    fixAction: "Raise bottom-third captions by +140px above safe-zone margin.",
    impact: "+2.1x Saves",
  },
];

const AUDIO_BARS = [
  8, 6, 9, 10, 72, 86, 64, 92, 78, 54, 88, 95, 70, 48, 36, 40, 34, 42, 68, 84,
  90, 62, 76, 82, 58, 74, 88, 94, 66, 52, 78, 86, 70, 60, 46, 80, 92, 84, 72, 88,
  76, 62, 54, 40,
];

const VIDEO_BLOCKS = [
  { name: "HOOK", pct: 18, tone: "bg-[#FF5A1F]/25 border-[#FF5A1F]/50 text-[#FFB399]" },
  { name: "A-ROLL", pct: 26, tone: "bg-white/[0.06] border-white/15 text-zinc-200" },
  { name: "B-ROLL UI", pct: 22, tone: "bg-sky-500/15 border-sky-400/35 text-sky-200" },
  { name: "PROOF", pct: 19, tone: "bg-white/[0.06] border-white/15 text-zinc-200" },
  { name: "CTA", pct: 15, tone: "bg-emerald-500/15 border-emerald-400/35 text-emerald-200" },
];

const HOOK_OPTIONS = [
  {
    tag: "Hinglish • Pattern Interrupt",
    line: "\"Agar aapki Reel 200 views pe ruk rahi hai, toh 0.8 second ki yeh editing galti check karo.\"",
  },
  {
    tag: "English • Contrarian",
    line: "\"Your script isn't broken—your first 1.1 seconds of silence is killing 40% of your reach.\"",
  },
];

function formatSmpte(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_SECONDS, sec));
  const whole = Math.floor(clamped);
  const frames = Math.floor((clamped - whole) * 60);
  const mm = String(Math.floor(whole / 60)).padStart(2, "0");
  const ss = String(whole % 60).padStart(2, "0");
  const ff = String(frames).padStart(2, "0");
  return `00:${mm}:${ss}:${ff}`;
}

export default function HeroStudioDemo() {
  const [playing, setPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0.4);
  const [safeZone, setSafeZone] = useState<"IG Reels" | "YT Shorts" | "Off">("IG Reels");
  const [showHookRewrite, setShowHookRewrite] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentSec((prev) => {
        const next = prev + dt;
        return next >= TOTAL_SECONDS ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const activeIssue = useMemo(() => {
    if (currentSec < 3.2) return ISSUE_PINS[0];
    if (currentSec < 8.0) return ISSUE_PINS[1];
    return ISSUE_PINS[2];
  }, [currentSec]);

  const activeCaption = useMemo(() => {
    if (currentSec < 1.3) return { text: "[ ... 1.1s DEAD AIR ... ]", warn: true, low: false };
    if (currentSec < 4.0) return { text: "YEH 3 AI TOOLS MISSING THE", warn: false, low: false };
    if (currentSec < 8.4) return { text: "EXACT FRAME RETENTION DROP", warn: false, low: false };
    if (currentSec < 13.0) return { text: "COMMENT 'AUDIT' FOR LINK", warn: true, low: true };
    return { text: "SAVE BEFORE EDITING NEXT REEL", warn: false, low: false };
  }, [currentSec]);

  const retentionPct = useMemo(() => {
    const ratio = currentSec / TOTAL_SECONDS;
    return Math.round(98 - ratio * 29);
  }, [currentSec]);

  const playheadPct = (currentSec / TOTAL_SECONDS) * 100;

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setCurrentSec(pct * TOTAL_SECONDS);
  };

  const jumpToIssue = (pin: IssuePin) => {
    setPlaying(false);
    setCurrentSec(pin.timeSec);
  };

  return (
    <div className="relative mx-auto w-full max-w-6xl rounded-2xl border border-white/[0.1] bg-[#0B0B0E] shadow-[0_30px_120px_rgba(0,0,0,0.9)]">
      <BorderBeam />

      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0F0F13] px-4 py-2.5 sm:px-5 rounded-t-2xl">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </div>
          <div className="h-3.5 w-px bg-white/10" />
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#8A8A93]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#F5F5F2]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF5A1F]" />
              AI_Money_Maker_Reel.mp4
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="hidden sm:inline">1080×1920</span>
            <span className="hidden md:inline text-white/20">|</span>
            <span className="hidden md:inline">60.0 FPS</span>
            <span className="hidden lg:inline text-white/20">|</span>
            <span className="hidden lg:inline text-emerald-400">-14.2 LUFS</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Live Timecode */}
          <div className="rounded-md border border-white/10 bg-[#060607] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#F5F5F2] tabular-nums">
            {formatSmpte(currentSec)}
          </div>

          {/* Play / Pause Button */}
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F5F5F2] transition hover:bg-white/[0.12]"
            aria-label={playing ? "Pause preview" : "Play preview"}
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
            <span>{playing ? "PAUSE" : "PLAY"}</span>
          </button>

          {/* Safe-Zone HUD Switch */}
          <div className="hidden items-center rounded-md border border-white/10 bg-[#060607] p-0.5 font-mono text-[10px] sm:flex">
            {(["IG Reels", "YT Shorts", "Off"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSafeZone(mode)}
                className={cn(
                  "rounded px-2 py-0.5 transition",
                  safeZone === mode
                    ? "bg-[#F5F5F2] font-bold text-[#060607]"
                    : "text-[#8A8A93] hover:text-[#F5F5F2]"
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main NLE Dual-Pane Body */}
      <div className="grid gap-0 lg:grid-cols-12">
        {/* Left: 9:16 Cinema Canvas Preview */}
        <div className="flex flex-col items-center justify-center border-b border-white/[0.08] bg-[#070709] p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="mb-2.5 flex w-full max-w-[235px] items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8A8A93]">
            <span className="flex items-center gap-1.5">
              <Layers className="h-3 w-3 text-[#FF5A1F]" />
              PROGRAM · 9:16
            </span>
            <span className="text-emerald-400">RETENTION {retentionPct}%</span>
          </div>

          <div className="relative aspect-[9/16] w-full max-w-[235px] overflow-hidden rounded-xl border border-white/15 bg-[#101014] shadow-2xl">
            {/* Subtle Studio Subject / Grading Backdrop */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(255,90,31,0.14),rgba(16,16,20,0.96)_68%)]" />
            <div className="bg-studio-grid absolute inset-0 opacity-60" />

            {/* Subject Silhouette & Studio Keylight */}
            <div className="absolute inset-x-0 bottom-12 top-10 flex flex-col items-center justify-center">
              <div className="h-14 w-14 rounded-full border border-white/15 bg-gradient-to-b from-zinc-700/70 to-zinc-900/90 shadow-lg" />
              <div className="mt-2 h-24 w-28 rounded-t-[36px] border border-white/10 bg-gradient-to-b from-zinc-800/80 to-zinc-950/95" />
            </div>

            {/* Top Safe Margin Label */}
            <div className="absolute inset-x-3 top-2.5 flex items-center justify-between font-mono text-[9px] text-white/50">
              <span>REC ● 60P</span>
              <span>{safeZone !== "Off" ? `${safeZone.toUpperCase()} HUD` : "CLEAN FEED"}</span>
            </div>

            {/* Dynamic Kinetic Caption Preview */}
            <motion.div
              key={activeCaption.text}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "absolute inset-x-4 text-center transition-all duration-300",
                activeCaption.low ? "bottom-7" : "bottom-20"
              )}
            >
              <span
                className={cn(
                  "inline-block rounded-md px-2.5 py-1 font-sans text-[11px] font-extrabold uppercase tracking-wide shadow-lg",
                  activeCaption.warn
                    ? "border border-[#FF5A1F] bg-[#FF5A1F]/25 text-white"
                    : "bg-[#F5F5F2] text-[#060607]"
                )}
              >
                {activeCaption.text}
              </span>
            </motion.div>

            {/* Safe-Zone UI Overlay (IG Reels / YT Shorts) */}
            {safeZone !== "Off" && (
              <>
                {/* Right Side Social Action Rail */}
                <div className="pointer-events-none absolute bottom-16 right-2 flex flex-col items-center gap-3 text-white/75">
                  <Heart className="h-4 w-4" />
                  <MessageCircle className="h-4 w-4" />
                  <Share2 className="h-4 w-4" />
                </div>

                {/* Bottom UI Exclusion Zone */}
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 bottom-0 border-t px-3 py-2 transition-colors",
                    activeCaption.low
                      ? "border-[#FF5A1F] bg-[#FF5A1F]/20"
                      : "border-dashed border-white/25 bg-black/55"
                  )}
                >
                  <div className="flex items-center justify-between font-mono text-[9px]">
                    <span className="text-white/80">@creator_handle</span>
                    {activeCaption.low && (
                      <span className="rounded bg-[#FF5A1F] px-1.5 py-0.5 font-bold text-black">
                        UI CLASH
                      </span>
                    )}
                  </div>
                  <div className="mt-1 h-1.5 w-28 rounded bg-white/20" />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: NLE Multi-Track Timeline + Fix Drawer */}
        <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8">
          {/* Top Metrics Strip */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "VIRAL SCORE", val: "89", unit: "/100", tone: "text-emerald-400" },
              { label: "0–3S HOOK", val: "92", unit: "/100", tone: "text-[#F5F5F2]" },
              { label: "DEAD AIR", val: "1.1", unit: "sec", tone: "text-[#FF5A1F]" },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/[0.08] bg-[#111115] px-3.5 py-2.5"
              >
                <div className="font-mono text-[10px] tracking-wider text-[#8A8A93]">
                  {m.label}
                </div>
                <div className={cn("mt-0.5 font-mono text-xl font-bold sm:text-2xl", m.tone)}>
                  {m.val}
                  <span className="ml-0.5 text-xs font-normal text-[#63636C]">{m.unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Scrubbable NLE Multi-Track Timeline */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#8A8A93]">
              <span>CLICK TIMELINE OR MARKERS TO SCRUB PLAYHEAD</span>
              <span>00:00 — 00:18</span>
            </div>

            <div
              ref={timelineRef}
              onClick={handleScrub}
              className="relative cursor-pointer select-none space-y-2 rounded-xl border border-white/[0.08] bg-[#070709] p-3"
            >
              {/* Moving Playhead Needle */}
              <div
                className="pointer-events-none absolute inset-y-1 z-20 w-px bg-[#FF5A1F] shadow-[0_0_12px_rgba(255,90,31,0.9)]"
                style={{ left: `calc(${playheadPct}% )` }}
              >
                <div className=" -ml-1.5 -mt-1 h-2.5 w-3 rounded-t-sm bg-[#FF5A1F]" />
              </div>

              {/* V1 VIDEO Track */}
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 font-mono text-[9px] text-[#63636C]">V1 VID</span>
                <div className="flex h-7 flex-1 gap-1">
                  {VIDEO_BLOCKS.map((blk) => (
                    <div
                      key={blk.name}
                      style={{ width: `${blk.pct}%` }}
                      className={cn(
                        "flex items-center justify-center rounded border font-mono text-[9px] font-semibold tracking-wider",
                        blk.tone
                      )}
                    >
                      <span className="truncate px-1">{blk.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* A1 AUDIO Waveform Track */}
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 font-mono text-[9px] text-[#63636C]">A1 AUD</span>
                <div className="relative flex h-9 flex-1 items-center gap-[2px] overflow-hidden rounded border border-white/[0.06] bg-[#0B0B0E] px-1">
                  {/* Dead-Air Hatched Overlay 0.0 - 1.1s */}
                  <div
                    className="bg-dead-air absolute inset-y-0 left-0 border-r border-[#FF5A1F]/70"
                    style={{ width: "8%" }}
                    title="1.1s Dead Silence"
                  />
                  {AUDIO_BARS.map((h, i) => {
                    const barPct = (i / AUDIO_BARS.length) * 100;
                    const passed = barPct <= playheadPct;
                    return (
                      <div
                        key={i}
                        style={{ height: `${h}%` }}
                        className={cn(
                          "flex-1 rounded-full transition-colors duration-150",
                          i < 4
                            ? "bg-[#FF5A1F]/80"
                            : passed
                              ? "bg-[#F5F5F2]/85"
                              : "bg-white/20"
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              {/* R1 RETENTION Curve Track */}
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 font-mono text-[9px] text-[#63636C]">R1 RET</span>
                <div className="relative h-10 flex-1 overflow-hidden rounded border border-white/[0.06] bg-[#0B0B0E]">
                  <svg
                    viewBox="0 0 400 48"
                    preserveAspectRatio="none"
                    className="h-full w-full"
                  >
                    <defs>
                      <linearGradient id="retFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,10 Q60,12 110,18 T230,26 T330,30 L400,34 L400,48 L0,48 Z"
                      fill="url(#retFill)"
                    />
                    <path
                      d="M0,10 Q60,12 110,18 T230,26 T330,30 L400,34"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                    />
                    <path
                      d="M0,10 Q75,26 150,34 T300,42 L400,45"
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Diagnostic Marker Pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {ISSUE_PINS.map((pin) => {
              const active = activeIssue.id === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => jumpToIssue(pin)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition",
                    active
                      ? "border-[#FF5A1F]/70 bg-[#FF5A1F]/15 text-[#F5F5F2]"
                      : "border-white/10 bg-[#111115] text-[#8A8A93] hover:border-white/25 hover:text-[#F5F5F2]"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      pin.severity === "critical" ? "bg-[#FF5A1F]" : "bg-amber-400"
                    )}
                  />
                  <span className="font-bold">{pin.timecode}</span>
                  <span>{pin.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Fix Recommendation Card */}
          <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#111115] p-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeIssue.id}-${showHookRewrite}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                {!showHookRewrite ? (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                        <span className="inline-flex items-center gap-1 rounded bg-[#FF5A1F]/20 px-1.5 py-0.5 font-bold text-[#FF5A1F]">
                          <AlertTriangle className="h-3 w-3" />
                          {activeIssue.track} · {activeIssue.timecode}
                        </span>
                        <span className="text-emerald-400">{activeIssue.impact}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#F5F5F2]">
                        {activeIssue.diagnosis}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-[#8A8A93]">
                        <Scissors className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
                        <span>Fix: {activeIssue.fixAction}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowHookRewrite(true)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 font-mono text-[11px] font-semibold text-[#F5F5F2] transition hover:bg-white/[0.14]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#FF5A1F]" />
                      <span>Show Rewritten Hooks</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        <Volume2 className="h-3.5 w-3.5" />
                        AI-Rewritten Spoken Hooks (0–3s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowHookRewrite(false)}
                        className="font-mono text-[10px] text-[#8A8A93] hover:text-white"
                      >
                        ← Back to Cut Fix
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {HOOK_OPTIONS.map((opt) => (
                        <div
                          key={opt.tag}
                          className="rounded-lg border border-white/[0.08] bg-[#070709] p-2.5"
                        >
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#FF5A1F]">
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span>{opt.tag}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#F5F5F2]">
                            {opt.line}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
