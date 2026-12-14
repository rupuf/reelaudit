"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  Heart,
  MessageCircle,
  Music2,
  Send,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AuditMistake, LocalTelemetry } from "@/types/audit";

interface VideoPlayerHUDProps {
  videoUrl: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  mistakes: AuditMistake[];
  telemetry: LocalTelemetry;
  currentTime: number;
  onTimeUpdate: (t: number) => void;
  onSeek: (t: number) => void;
}

type SafeOverlayMode = "off" | "reels" | "shorts";

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VideoPlayerHUD({
  videoUrl,
  videoRef,
  mistakes,
  telemetry,
  currentTime,
  onTimeUpdate,
  onSeek,
}: VideoPlayerHUDProps) {
  const [overlay, setOverlay] = useState<SafeOverlayMode>("off");
  const isVertical = telemetry.specs.aspectRatio === "9:16" || telemetry.specs.height >= telemetry.specs.width;
  const dur = Math.max(1, telemetry.specs.duration);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const handler = () => onTimeUpdate(v.currentTime || 0);
    v.addEventListener("timeupdate", handler);
    return () => v.removeEventListener("timeupdate", handler);
  }, [videoRef, onTimeUpdate]);

  return (
    <div className="print-card sticky top-20 space-y-4 rounded-2xl border border-zinc-800 bg-[#111116] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Video Inspector
        </span>

        {/* Safe-Zone HUD Toggle */}
        <div className="no-print flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] p-0.5 text-[11px] font-semibold">
          <Eye className="ml-1.5 mr-0.5 h-3 w-3 text-zinc-500" />
          {(
            [
              { id: "off", label: "Clean" },
              { id: "reels", label: "Reels HUD" },
              { id: "shorts", label: "Shorts HUD" },
            ] as Array<{ id: SafeOverlayMode; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setOverlay(item.id)}
              className={`rounded-md px-2 py-1 transition ${
                overlay === item.id
                  ? "bg-violet-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Video Frame Container */}
      <div className="relative mx-auto flex justify-center overflow-hidden rounded-xl border border-zinc-800 bg-black">
        <div className={`relative w-full ${isVertical ? "max-w-[300px] aspect-[9/16]" : "aspect-video"}`}>
          {videoUrl ? (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              className="h-full w-full object-contain bg-black"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-[#151320] to-zinc-950 p-5 text-center">
              <ShieldAlert className="mb-2 h-8 w-8 text-violet-400" />
              <p className="text-sm font-bold text-white">Demo Preview Mode</p>
              <p className="mt-1 text-xs text-zinc-400">
                Upload an MP4/MOV video to scrub and play live footage synced with mistake pins.
              </p>
              <div className="mt-4 rounded-lg border border-zinc-800 bg-black/50 px-3 py-1.5 text-xs font-mono text-violet-300">
                Marker at {fmtSec(currentTime)}
              </div>
            </div>
          )}

          {/* Instagram Reels / YouTube Shorts Safe-Zone HUD Overlay */}
          {overlay !== "off" && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {/* Top danger bar */}
              <div className="absolute inset-x-0 top-0 h-[11%] border-b border-dashed border-amber-400/50 bg-amber-500/10 px-3 pt-2">
                <span className="rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                  Top System Zone (Avoid Text)
                </span>
              </div>

              {/* Right action column */}
              <div className="absolute bottom-[16%] right-2 flex flex-col items-center gap-3 rounded-xl border border-dashed border-rose-400/50 bg-rose-500/15 px-1.5 py-2.5 text-white/90">
                {overlay === "reels" ? (
                  <>
                    <Heart className="h-4 w-4" />
                    <MessageCircle className="h-4 w-4" />
                    <Send className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <ThumbsUp className="h-4 w-4" />
                    <ThumbsDown className="h-4 w-4" />
                    <MessageCircle className="h-4 w-4" />
                  </>
                )}
              </div>

              {/* Bottom caption/ticker danger zone */}
              <div className="absolute inset-x-0 bottom-0 h-[21%] border-t border-dashed border-rose-400/60 bg-rose-500/15 p-3 flex flex-col justify-end">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-white/90">
                  <div className="h-4 w-4 rounded-full bg-violet-500" />
                  <span>@creator_handle</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9px] text-rose-200">
                  <Music2 className="h-3 w-3" />
                  <span>Original Audio • {overlay === "reels" ? "Reels UI Danger Zone" : "Shorts UI Danger Zone"}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Clickable Mistake Timeline Bar */}
      <div className="no-print space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Mistake Markers (Click to Seek)</span>
          <span className="font-mono text-zinc-300">
            {fmtSec(currentTime)} / {fmtSec(dur)}
          </span>
        </div>
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            onSeek(Number((frac * dur).toFixed(2)));
          }}
          className="relative h-6 cursor-pointer rounded-lg border border-zinc-800 bg-[#09090B]"
        >
          {/* Playhead */}
          <div
            className="absolute inset-y-0 w-0.5 bg-white/80"
            style={{ left: `${Math.min(100, (currentTime / dur) * 100)}%` }}
          />
          {mistakes.map((m) => {
            const leftPct = Math.min(97, Math.max(1, (m.timestamp / dur) * 100));
            const color =
              m.severity === "critical"
                ? "bg-rose-500"
                : m.severity === "warning"
                  ? "bg-amber-400"
                  : "bg-sky-400";
            return (
              <button
                key={m.id}
                type="button"
                title={`${fmtSec(m.timestamp)} — ${m.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSeek(m.timestamp);
                }}
                style={{ left: `${leftPct}%` }}
                className={`absolute top-1/2 h-3.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm ${color} ring-2 ring-black transition hover:scale-125`}
              />
            );
          })}
        </div>
      </div>

      {/* Real Measured Technical Specs */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border border-zinc-800/80 bg-[#09090B] p-2.5">
          <div className="text-[10px] text-zinc-500">Resolution &amp; Aspect</div>
          <div className="mt-0.5 font-semibold text-zinc-200">
            {telemetry.specs.width}×{telemetry.specs.height} ({telemetry.specs.aspectRatio})
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-[#09090B] p-2.5">
          <div className="text-[10px] text-zinc-500">FPS &amp; File Size</div>
          <div className="mt-0.5 font-semibold text-zinc-200">
            {telemetry.specs.fps} fps • {telemetry.specs.fileSizeMB} MB
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-[#09090B] p-2.5">
          <div className="text-[10px] text-zinc-500">Scene Cuts &amp; Pace</div>
          <div className="mt-0.5 font-semibold text-zinc-200">
            {telemetry.visual.totalCuts} cuts (~{telemetry.visual.avgCutIntervalSec}s avg)
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-[#09090B] p-2.5">
          <div className="text-[10px] text-zinc-500">Dead Air Detected</div>
          <div
            className={`mt-0.5 font-semibold ${
              telemetry.audio.totalDeadAirSec > 1.5 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {telemetry.audio.totalDeadAirSec}s total
          </div>
        </div>
      </div>
    </div>
  );
}
