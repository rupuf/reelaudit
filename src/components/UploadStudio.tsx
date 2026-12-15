"use client";

import { useRef, useState } from "react";
import {
  Check,
  Film,
  Flame,
  Play,
  Sparkles,
  UploadCloud,
  Wand2,
  Youtube,
  Instagram,
  Smartphone,
} from "lucide-react";
import { LanguageMode, PlatformType } from "@/types/audit";

interface UploadStudioProps {
  language: LanguageMode;
  hasApiKey: boolean;
  isAnalyzing: boolean;
  progressStep: number;
  errorMsg: string | null;
  onAnalyze: (file: File, platform: PlatformType, niche: string) => void;
  onLoadDemo: () => void;
}

const NICHES = [
  "Storytelling / History",
  "Tech & AI",
  "Finance & Business",
  "Motivation",
  "Education",
  "Comedy / Roast",
  "Gaming",
  "Fitness & Health",
  "Lifestyle / Vlog",
];

const PLATFORMS: Array<{ id: PlatformType; label: string; desc: string; icon: typeof Instagram }> = [
  { id: "Instagram Reels", label: "Instagram Reels", desc: "9:16 • Fast 0–3s hook", icon: Instagram },
  { id: "YouTube Shorts", label: "YouTube Shorts", desc: "9:16 • Loop & pace audit", icon: Smartphone },
  { id: "YouTube Long", label: "YouTube Video", desc: "16:9 • Retention & cuts", icon: Youtube },
];

export default function UploadStudio({
  language,
  hasApiKey,
  isAnalyzing,
  progressStep,
  errorMsg,
  onAnalyze,
  onLoadDemo,
}: UploadStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [platform, setPlatform] = useState<PlatformType>("Instagram Reels");
  const [niche, setNiche] = useState("Tech & AI");

  const handleFile = (f?: File | null) => {
    if (!f) return;
    if (f.size > 2.1 * 1024 * 1024 * 1024) {
      alert("Maximum supported video size is 2 GB.");
      return;
    }
    setSelectedFile(f);
  };

  const progressLabels = hasApiKey
    ? [
        "Uploading & preparing video stream...",
        "Scanning audio silences, loudness & scene cuts...",
        "Analyzing spoken hook & visual frames with ReelAudit AI...",
        "Building retention curve & viral fix dashboard...",
      ]
    : [
        "Reading video container & keyframes...",
        "Measuring dead-air silences & speech energy...",
        "Scanning scene cuts, lighting & 9:16 safe zones...",
        "Generating timestamped audit dashboard...",
      ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero Banner */}
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0D0D10] px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#B4B4BC]">
          <Flame className="h-3.5 w-3.5 text-[#FF5A1F]" />
          <span>ReelAudit Studio Engine Ready</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#F5F5F2] sm:text-5xl">
          Find Why Viewers{" "}
          <span className="font-serif text-[1.06em] font-normal italic text-[#F5F5F2]">
            Swipe Away
          </span>{" "}
          Before You Post
        </h1>
        <p className="mt-3 text-sm text-[#8A8A93] sm:text-base">
          Apna Reel, Short ya YouTube video upload karo. ReelAudit audio silences, cut rhythm, 0–3s hook strength, safe zones, aur retention curve check karke exact fixes deta hai.
        </p>
      </div>

      {/* Main Studio Card */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Dropzone Column */}
        <div className="lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => !isAnalyzing && fileInputRef.current?.click()}
            className={`relative flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? "border-violet-500 bg-violet-500/10"
                : selectedFile
                  ? "border-emerald-500/50 bg-[#111116]"
                  : "border-zinc-800 bg-[#111116] hover:border-zinc-700 hover:bg-[#14141B]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            {isAnalyzing ? (
              <div className="w-full max-w-md space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600/20 text-violet-400 animate-pulse">
                  <Wand2 className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-bold text-white">Auditing Your Video...</h3>
                <div className="space-y-2.5 text-left">
                  {progressLabels.map((lbl, idx) => {
                    const done = idx < progressStep;
                    const active = idx === progressStep;
                    return (
                      <div
                        key={lbl}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          done
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : active
                              ? "border-violet-500/40 bg-violet-500/15 text-white"
                              : "border-zinc-800/80 bg-[#09090B]/60 text-zinc-500"
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            done
                              ? "bg-emerald-500 text-black"
                              : active
                                ? "bg-violet-500 text-white animate-pulse"
                                : "bg-zinc-800 text-zinc-500"
                          }`}
                        >
                          {done ? <Check className="h-3 w-3" /> : idx + 1}
                        </div>
                        <span>{lbl}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : selectedFile ? (
              <div className="space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                  <Film className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-base font-bold text-white">{selectedFile.name}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Click to change video
                  </p>
                </div>
                <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Ready for {language} Audit
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-[#09090B] text-violet-400">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-base font-bold text-white">
                    Drop your Reel or YouTube video here
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Supports MP4, MOV, WEBM up to 2 GB (Instant Browser Frame Scan)
                  </p>
                </div>
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700">
                    Browse Computer
                  </span>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Configuration Column */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111116] p-5 lg:col-span-5">
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                1. Target Platform
              </label>
              <div className="grid grid-cols-1 gap-2">
                {PLATFORMS.map(({ id, label, desc, icon: Icon }) => {
                  const active = platform === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPlatform(id)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        active
                          ? "border-violet-500 bg-violet-500/15 text-white"
                          : "border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 ${active ? "text-violet-400" : "text-zinc-500"}`} />
                        <div>
                          <div className="text-sm font-semibold">{label}</div>
                          <div className="text-[11px] text-zinc-500">{desc}</div>
                        </div>
                      </div>
                      <div
                        className={`h-2.5 w-2.5 rounded-full ${
                          active ? "bg-violet-400" : "bg-zinc-800"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                2. Content Niche (Select or Type Custom)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {NICHES.map((item) => {
                  const active = niche === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setNiche(item)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-orange-500/60 bg-orange-500/15 text-orange-300"
                          : "border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Apna custom niche likho (e.g. Horror Story, Cricket, Cooking, Facts...)"
                className="mt-2.5 w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-orange-500/70 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 space-y-2.5 pt-2">
            <button
              type="button"
              disabled={!selectedFile || isAnalyzing}
              onClick={() => selectedFile && onAnalyze(selectedFile, platform, niche)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F2] px-5 py-3 text-sm font-bold text-[#060607] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Sparkles className="h-4 w-4 text-[#FF5A1F]" />
              <span>{isAnalyzing ? "Analyzing Video..." : `Analyze Video (${language})`}</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onLoadDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#060607] px-4 py-2.5 text-xs font-semibold text-[#D4D4DC] transition hover:border-white/25 hover:text-white disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Try Sample Viral Audit Dashboard (No Upload Needed)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feature Highlights Strip */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Timestamped Mistakes",
            desc: "Dead pauses, slow 0–3s intros & static stretches pinned directly on your video timeline.",
          },
          {
            title: "Real Safe-Zone HUD",
            desc: "Preview Instagram Reels & YouTube Shorts UI overlays directly over your video player.",
          },
          {
            title: "Viral Rewrites & Export",
            desc: "Get 3 rewritten 0–3s hooks, SEO titles, hashtags & 1-click Print/PDF client reports.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-2xl border border-zinc-800/80 bg-[#111116]/70 p-4"
          >
            <h3 className="text-sm font-bold text-white">{f.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
