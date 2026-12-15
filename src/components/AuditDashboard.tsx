"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  Hash,
  Image as ImageIcon,
  Info,
  Loader2,
  Play,
  Printer,
  Scissors,
  Sparkles,
  TrendingUp,
  Volume2,
  Wand2,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AuditReport, MistakeSeverity } from "@/types/audit";
import VideoPlayerHUD from "./VideoPlayerHUD";

interface AuditDashboardProps {
  report: AuditReport;
  videoUrl: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  currentTime: number;
  onTimeUpdate: (t: number) => void;
  onSeek: (t: number) => void;
  hasProFeatures?: boolean;
  onRequireUpgrade?: () => void;
  onReset: () => void;
}

type TabId = "overview" | "mistakes" | "hooks" | "seo";

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function scoreColor(val: number): string {
  if (val >= 80) return "text-emerald-400";
  if (val >= 62) return "text-amber-400";
  return "text-rose-400";
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className="no-print inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition hover:bg-zinc-700"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

export default function AuditDashboard({
  report,
  videoUrl,
  videoRef,
  currentTime,
  onTimeUpdate,
  onSeek,
  hasProFeatures = true,
  onRequireUpgrade,
  onReset,
}: AuditDashboardProps) {
  const [tab, setTab] = useState<TabId>("overview");
  const [sevFilter, setSevFilter] = useState<"all" | MistakeSeverity>("all");
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});
  const [seoAngle, setSeoAngle] = useState("Curiosity & FOMO");
  const [seoLang, setSeoLang] = useState<"Hinglish" | "English">(report.language);
  const [seoKeyword, setSeoKeyword] = useState(report.seo.ctaKeyword || "PDF");
  const [seoLoading, setSeoLoading] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const [generatedSeo, setGeneratedSeo] = useState<{
    titles: string[];
    description: string;
    tags: string[];
  } | null>(null);

  const handleGenerateViralSeo = async () => {
    setSeoError(null);
    setSeoLoading(true);
    try {
      const res = await fetch("/api/generate-seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: report.fileName,
          platform: report.platform,
          niche: report.niche,
          language: seoLang,
          angle: seoAngle,
          ctaKeyword: seoKeyword,
          summary: report.summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed.");
      setGeneratedSeo({
        titles: data.titles || [],
        description: data.description || "",
        tags: data.tags || [],
      });
    } catch (err) {
      setSeoError(err instanceof Error ? err.message : "Failed to generate.");
    } finally {
      setSeoLoading(false);
    }
  };

  const filteredMistakes =
    sevFilter === "all"
      ? report.mistakes
      : report.mistakes.filter((m) => m.severity === sevFilter);

  const verdictStyle =
    report.overallVerdict === "Viral Ready"
      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
      : report.overallVerdict === "Strong Potential"
        ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
        : report.overallVerdict === "Needs Hook Fix"
          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
          : "border-rose-500/40 bg-rose-500/15 text-rose-300";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top Action Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="no-print flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#111116] px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>New Audit</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="print-text-dark text-lg font-extrabold text-white sm:text-xl">
                {report.fileName}
              </h1>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verdictStyle}`}>
                {report.overallVerdict}
              </span>
              <span className="rounded-md border border-white/10 bg-[#0D0D10] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#8A8A93]">
                {report.engine === "gemini"
                  ? "ReelAudit AI Pro"
                  : report.engine === "demo"
                    ? "Sample Audit"
                    : "ReelAudit Signal Engine"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              {report.platform} • {report.niche} • {report.language} Report
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!hasProFeatures && onRequireUpgrade) {
              onRequireUpgrade();
              return;
            }
            window.print();
          }}
          className="no-print flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          <Printer className="h-4 w-4" />
          <span>{hasProFeatures ? "Export PDF Report" : "Export PDF (Pro ₹499)"}</span>
        </button>
      </div>

      {/* Engine Info / Warning Banner */}
      {report.warning && (
        <div className="no-print mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{report.warning}</span>
        </div>
      )}

      {/* 4 KPI Score Cards */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Viral Chance Score", val: report.scores.viralChance, icon: Flame, sub: "Overall feed algorithm fit" },
          { label: "0–3s Hook Score", val: report.scores.hookScore, icon: Zap, sub: "Scroll-stop visual + opening" },
          { label: "Retention & Pacing", val: report.scores.retentionScore, icon: TrendingUp, sub: "Cut rate & zero dead-air flow" },
          { label: "Audio & Visuals", val: report.scores.audioVisualScore, icon: Volume2, sub: "Voice clarity, light & sharpness" },
        ].map(({ label, val, icon: Icon, sub }) => (
          <div
            key={label}
            className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400">{label}</span>
              <Icon className="h-4 w-4 text-violet-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className={`text-3xl font-extrabold ${scoreColor(val)}`}>{val}</span>
              <span className="text-xs text-zinc-500">/ 100</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={`h-full rounded-full ${
                  val >= 80 ? "bg-emerald-500" : val >= 62 ? "bg-amber-400" : "bg-rose-500"
                }`}
                style={{ width: `${Math.min(100, Math.max(4, val))}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sticky Player + HUD */}
        <div className="lg:col-span-4">
          <VideoPlayerHUD
            videoUrl={videoUrl}
            videoRef={videoRef}
            mistakes={report.mistakes}
            telemetry={report.telemetry}
            currentTime={currentTime}
            onTimeUpdate={onTimeUpdate}
            onSeek={onSeek}
          />
        </div>

        {/* Right Analytics Workspace */}
        <div className="space-y-5 lg:col-span-8">
          {/* Tab Switcher */}
          <div className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-zinc-800 bg-[#111116] p-1.5">
            {(
              [
                { id: "overview", label: "Retention & Overview" },
                { id: "mistakes", label: `Mistakes & Cuts (${report.mistakes.length})` },
                { id: "hooks", label: `Hook Rewrites (${report.hookRewrites.length})` },
                { id: "seo", label: "SEO & Packaging" },
              ] as Array<{ id: TabId; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-violet-600 text-white shadow"
                    : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {tab === "overview" && (
            <div className="space-y-5">
              {/* Executive Verdict */}
              <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5">
                <h2 className="print-text-dark text-sm font-bold text-white">AI Audit Summary</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{report.summary}</p>
              </div>

              {/* Retention Curve + Radar Grid */}
              <div className="grid gap-5 xl:grid-cols-12">
                <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5 xl:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="print-text-dark text-sm font-bold text-white">
                        Predicted Viewer Retention Curve
                      </h3>
                      <p className="text-[11px] text-zinc-400">
                        Violet = Your Video • Dashed Gray = Viral Niche Benchmark
                      </p>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={report.retentionCurve}
                        onClick={(state) => {
                          const idx = state?.activeTooltipIndex;
                          if (typeof idx === "number" && report.retentionCurve[idx]) {
                            onSeek(report.retentionCurve[idx].timeSec);
                          }
                        }}
                      >
                        <defs>
                          <linearGradient id="retGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                        <XAxis dataKey="label" stroke="#71717A" fontSize={11} />
                        <YAxis domain={[0, 100]} stroke="#71717A" fontSize={11} unit="%" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#09090B",
                            borderColor: "#3F3F46",
                            borderRadius: "12px",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="benchmark"
                          name="Viral Benchmark %"
                          stroke="#71717A"
                          strokeDasharray="4 4"
                          fill="transparent"
                          strokeWidth={1.8}
                        />
                        <Area
                          type="monotone"
                          dataKey="retention"
                          name="Your Retention %"
                          stroke="#8b5cf6"
                          fill="url(#retGrad)"
                          strokeWidth={2.6}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5 xl:col-span-5">
                  <h3 className="print-text-dark text-sm font-bold text-white">6-Axis Creator Radar</h3>
                  <p className="mb-2 text-[11px] text-zinc-400">Hook, Pacing, Audio, Visual &amp; CTA balance</p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={report.radar}>
                        <PolarGrid stroke="#27272A" />
                        <PolarAngleAxis dataKey="axis" stroke="#A1A1AA" fontSize={10} />
                        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                          name="Score"
                          dataKey="score"
                          stroke="#f97316"
                          fill="#f97316"
                          fillOpacity={0.28}
                          strokeWidth={2}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Strengths & Top Priority Fixes */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="print-card rounded-2xl border border-emerald-500/20 bg-[#111116] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>What Works Well</span>
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-zinc-300">
                    {report.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="print-card rounded-2xl border border-orange-500/25 bg-[#111116] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-orange-400">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Top Priority Fixes</span>
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-zinc-300">
                    {report.priorityFixes.map((p, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-[10px] font-bold text-orange-300">
                          {i + 1}
                        </span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Post-Audit Action Checklist ("What To Do After Analysis") */}
              <div className="print-card rounded-2xl border border-white/10 bg-[#0D0D10] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Action Plan: Analyze Ke Baad Kya Karna Hai
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      Upload karne se pehle yeh 4 steps follow karein taaki retention aur views max ho sakein
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("seo")}
                    className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#F5F5F2] px-3 py-1.5 text-xs font-bold text-[#060607] hover:bg-white"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#FF5A1F]" />
                    <span>Create Viral Title &amp; Description</span>
                  </button>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      id: "s1",
                      step: "1. Replace Weak 0–3s Hook",
                      detail: report.hookRewrites[0]?.hookText
                        ? `Use: "${report.hookRewrites[0].hookText.slice(0, 72)}..."`
                        : "Cut slow intro & open directly with boldest claim.",
                      targetTab: "hooks" as TabId,
                      btn: "Open 3 Hooks",
                    },
                    {
                      id: "s2",
                      step: "2. Apply Cut Plan & Trim Dead Air",
                      detail:
                        report.mistakes[0]?.fix ||
                        "Remove silent pauses >= 0.75s and add punch-in zooms every 3s.",
                      targetTab: "mistakes" as TabId,
                      btn: "Open Mistakes & Cuts",
                    },
                    {
                      id: "s3",
                      step: "3. Verify 9:16 Safe-Zone HUD",
                      detail:
                        "Player par IG Reels / YT Shorts overlay ON karke check karein ki captions cut na hon.",
                      targetTab: "overview" as TabId,
                      btn: "Check Player",
                    },
                    {
                      id: "s4",
                      step: "4. Copy Viral Title, Description & Tags",
                      detail:
                        "High-CTR title, DM CTA description aur niche tags generate karke upload screen me paste karein.",
                      targetTab: "seo" as TabId,
                      btn: "Generate SEO",
                    },
                  ].map((item) => {
                    const done = Boolean(checkedActions[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition ${
                          done
                            ? "border-emerald-500/35 bg-emerald-500/10"
                            : "border-zinc-800 bg-[#09090B]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedActions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className="flex items-start gap-2.5 text-left"
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                              done
                                ? "border-emerald-400 bg-emerald-400 text-black"
                                : "border-zinc-600 text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                          <div>
                            <div
                              className={`text-xs font-bold ${
                                done ? "line-through text-zinc-400" : "text-white"
                              }`}
                            >
                              {item.step}
                            </div>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                              {item.detail}
                            </p>
                          </div>
                        </button>

                        {item.targetTab !== "overview" && (
                          <button
                            type="button"
                            onClick={() => setTab(item.targetTab)}
                            className="no-print shrink-0 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-zinc-700"
                          >
                            {item.btn}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MISTAKES & CUTS TAB */}
          {tab === "mistakes" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">Timestamped Mistakes &amp; Exact Fixes</h2>
                <div className="no-print flex gap-1.5">
                  {(["all", "critical", "warning", "tip"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSevFilter(s)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        sevFilter === s
                          ? "border-violet-500 bg-violet-500/20 text-white"
                          : "border-zinc-800 bg-[#111116] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredMistakes.map((m) => {
                  const badge =
                    m.severity === "critical"
                      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                      : m.severity === "warning"
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-sky-500/40 bg-sky-500/15 text-sky-300";
                  return (
                    <div
                      key={m.id}
                      className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-4 transition hover:border-zinc-700"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${badge}`}>
                            {m.severity}
                          </span>
                          <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                            {m.category}
                          </span>
                          <h3 className="print-text-dark text-sm font-bold text-white">{m.title}</h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSeek(m.timestamp)}
                          className="no-print inline-flex items-center gap-1 rounded-lg bg-violet-600/20 px-2.5 py-1 text-xs font-bold text-violet-300 hover:bg-violet-600/35"
                        >
                          <Play className="h-3 w-3" />
                          <span>
                            Jump to {fmtSec(m.timestamp)}
                            {m.endTimestamp ? `–${fmtSec(m.endTimestamp)}` : ""}
                          </span>
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">{m.description}</p>
                      <div className="mt-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-200">
                        <strong className="text-emerald-400">Fix: </strong>
                        {m.fix}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Editor Cut Plan */}
              <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Scissors className="h-4 w-4 text-orange-400" />
                  <span>Recommended Editor Cut Plan</span>
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500">
                        <th className="py-2 pr-3">Window</th>
                        <th className="py-2 pr-3">Action</th>
                        <th className="py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {report.cutPlan.map((c, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-3 font-mono text-violet-300">
                            <button
                              type="button"
                              onClick={() => onSeek(c.startSec)}
                              className="hover:underline"
                            >
                              {fmtSec(c.startSec)} – {fmtSec(c.endSec)}
                            </button>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-200">
                              {c.action}
                            </span>
                          </td>
                          <td className="py-2.5 text-zinc-400">{c.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* HOOK REWRITES TAB */}
          {tab === "hooks" && (
            <div className="space-y-4">
              <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  <span>3 Rewritten Viral 0–3s Hooks ({report.language})</span>
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Use any of these opening lines + visual directions to lift your 3-second hold rate above 78%.
                </p>

                <div className="mt-4 space-y-4">
                  {report.hookRewrites.map((h, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-zinc-800 bg-[#09090B] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold text-violet-300">
                          Option {i + 1} • {h.style}
                        </span>
                        <CopyButton text={h.hookText} label="Copy Hook" />
                      </div>
                      <p className="mt-2.5 text-sm font-semibold leading-relaxed text-white">
                        “{h.hookText}”
                      </p>
                      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                        <div className="rounded-xl border border-zinc-800/80 bg-[#111116] p-2.5 text-zinc-300">
                          <span className="block text-[10px] font-bold uppercase text-orange-400">
                            Visual Direction
                          </span>
                          {h.visualDirection}
                        </div>
                        <div className="rounded-xl border border-zinc-800/80 bg-[#111116] p-2.5 text-zinc-300">
                          <span className="block text-[10px] font-bold uppercase text-emerald-400">
                            Why It Works
                          </span>
                          {h.whyItWorks}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SEO & PACKAGING TAB */}
          {tab === "seo" && (
            <div className="space-y-4">
              {/* Interactive Viral Title, Description & Tags Generator */}
              <div className="no-print rounded-2xl border border-[#FF5A1F]/35 bg-[#0D0D10] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Wand2 className="h-4 w-4 text-[#FF5A1F]" />
                      <span>Create Viral Title, Description &amp; Tags</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Apne video ke liye naye viral titles, full description aur 12+ SEO tags 1 click me generate karein
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                      Angle / Style
                    </label>
                    <select
                      value={seoAngle}
                      onChange={(e) => setSeoAngle(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-[#060607] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
                    >
                      <option value="Curiosity & FOMO">Curiosity &amp; FOMO</option>
                      <option value="How-To / Authority">How-To / Authority</option>
                      <option value="Bold / Contrarian">Bold / Contrarian</option>
                      <option value="Storytelling">Storytelling</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                      Language
                    </label>
                    <select
                      value={seoLang}
                      onChange={(e) => setSeoLang(e.target.value as "Hinglish" | "English")}
                      className="w-full rounded-xl border border-zinc-800 bg-[#060607] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
                    >
                      <option value="Hinglish">Hinglish</option>
                      <option value="English">English</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-400">
                      CTA Comment Keyword
                    </label>
                    <input
                      type="text"
                      value={seoKeyword}
                      onChange={(e) => setSeoKeyword(e.target.value)}
                      placeholder="PDF / LINK / AI"
                      className="w-full rounded-xl border border-zinc-800 bg-[#060607] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={seoLoading}
                      onClick={() => {
                        if (!hasProFeatures && onRequireUpgrade) {
                          onRequireUpgrade();
                          return;
                        }
                        handleGenerateViralSeo();
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F5F5F2] py-2 text-xs font-bold text-[#060607] transition hover:bg-white disabled:opacity-50"
                    >
                      {seoLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#FF5A1F]" />
                      )}
                      <span>
                        {seoLoading
                          ? "Generating..."
                          : hasProFeatures
                            ? "Generate Viral Pack"
                            : "Unlock Pro (₹499/mo)"}
                      </span>
                    </button>
                  </div>
                </div>

                {seoError && (
                  <p className="mt-3 text-xs text-rose-400">{seoError}</p>
                )}

                {generatedSeo && (
                  <div className="mt-5 space-y-4 border-t border-zinc-800 pt-4">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        5 Fresh Viral Titles
                      </h4>
                      <div className="mt-2 space-y-1.5">
                        {generatedSeo.titles.map((t, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-[#060607] px-3 py-2 text-xs text-white"
                          >
                            <span>{t}</span>
                            <CopyButton text={t} />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          Viral Post Description
                        </h4>
                        <CopyButton text={generatedSeo.description} label="Copy Description" />
                      </div>
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-[#060607] p-3 font-sans text-xs leading-relaxed text-zinc-200">
                        {generatedSeo.description}
                      </pre>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          SEO Keywords &amp; Tags
                        </h4>
                        <CopyButton text={generatedSeo.tags.join(", ")} label="Copy Tags" />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {generatedSeo.tags.map((tg) => (
                          <span
                            key={tg}
                            className="rounded-lg border border-zinc-800 bg-[#060607] px-2.5 py-1 text-[11px] text-zinc-300"
                          >
                            {tg}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">High-CTR Titles</h3>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {report.seo.titles.map((t, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 text-xs text-zinc-200"
                      >
                        <span className="font-medium">{t}</span>
                        <CopyButton text={t} />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      Post Caption (CTA Keyword:{" "}
                      <span className="text-orange-400">{report.seo.ctaKeyword}</span>)
                    </h3>
                    <CopyButton text={report.seo.caption} label="Copy Caption" />
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-[#09090B] p-3.5 font-sans text-xs leading-relaxed text-zinc-300">
                    {report.seo.caption}
                  </pre>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
                      <Hash className="h-4 w-4 text-violet-400" />
                      <span>Niche Hashtags</span>
                    </h3>
                    <CopyButton text={report.seo.hashtags.join(" ")} label="Copy All" />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {report.seo.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg border border-zinc-800 bg-[#09090B] px-2.5 py-1 text-xs font-medium text-violet-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-orange-500/25 bg-orange-500/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-orange-300">
                    <ImageIcon className="h-4 w-4" />
                    <span>Thumbnail / Cover Frame Concept</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    {report.seo.thumbnailIdea}
                  </p>
                </div>
              </div>

              {report.telemetry.keyframes.length > 0 && (
                <div className="print-card rounded-2xl border border-zinc-800 bg-[#111116] p-5">
                  <h3 className="text-sm font-bold text-white">Extracted Video Keyframes</h3>
                  <p className="mb-3 text-[11px] text-zinc-400">Click any frame to jump video player to that moment</p>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {report.telemetry.keyframes.map((kf) => (
                      <button
                        key={kf.timestamp}
                        type="button"
                        onClick={() => onSeek(kf.timestamp)}
                        className="group overflow-hidden rounded-xl border border-zinc-800 bg-black text-left transition hover:border-violet-500"
                      >
                        <img
                          src={kf.dataUrl}
                          alt={`Frame ${kf.timestamp}s`}
                          className="h-28 w-full object-cover transition group-hover:scale-105"
                        />
                        <div className="bg-[#09090B] px-2 py-1 text-center font-mono text-[10px] text-zinc-300">
                          {fmtSec(kf.timestamp)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
