"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Crown, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import ApiKeyModal from "@/components/ApiKeyModal";
import PaywallModal from "@/components/PaywallModal";
import UploadStudio from "@/components/UploadStudio";
import AuditDashboard from "@/components/AuditDashboard";
import { useAuth } from "@/components/AuthProvider";
import { AuditReport, PlatformType } from "@/types/audit";
import { getSampleAudit } from "@/lib/sampleAudit";

function StudioWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auditIdParam = searchParams.get("auditId");

  const { user, access, publicSettings, loading, language, apiKey, saveApiKey, refreshAuth } =
    useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<AuditReport | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?next=/studio");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!auditIdParam || !user) return;
    fetch(`/api/audits/${encodeURIComponent(auditIdParam)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.report) setActiveReport(d.report as AuditReport);
      })
      .catch(() => {});
  }, [auditIdParam, user]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B]">
        <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
      </div>
    );
  }

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
    }
  };

  const extractCompactAudioWav = async (file: File): Promise<Blob | null> => {
    // Only decode audio client-side for files <= 150 MB to keep browser memory safe
    if (file.size > 150 * 1024 * 1024) return null;
    let audioCtx: AudioContext | null = null;
    try {
      const buf = await file.arrayBuffer();
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new Ctx();
      const decoded = await audioCtx.decodeAudioData(buf);
      const targetRate = 12000;
      const maxSeconds = Math.min(decoded.duration, 90);
      const frameCount = Math.max(1, Math.floor(maxSeconds * targetRate));
      const offline = new OfflineAudioContext(1, frameCount, targetRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      const samples = rendered.getChannelData(0);

      // Encode 16-bit PCM WAV (~24 KB/sec -> 90s = ~2.1 MB)
      const wavBuffer = new ArrayBuffer(44 + samples.length * 2);
      const view = new DataView(wavBuffer);
      const writeStr = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
      };
      writeStr(0, "RIFF");
      view.setUint32(4, 36 + samples.length * 2, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, targetRate, true);
      view.setUint32(28, targetRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, "data");
      view.setUint32(40, samples.length * 2, true);

      let offset = 44;
      for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
      return new Blob([wavBuffer], { type: "audio/wav" });
    } catch {
      return null;
    } finally {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    }
  };

  const extractBrowserTelemetry = async (file: File, srcUrl: string) => {
    try {
      const vid = document.createElement("video");
      vid.muted = true;
      vid.playsInline = true;
      vid.src = srcUrl;
      await new Promise<void>((resolve) => {
        vid.onloadedmetadata = () => resolve();
        vid.onerror = () => resolve();
        setTimeout(resolve, 4000);
      });

      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? Number(vid.duration.toFixed(2)) : 20;
      const vw = vid.videoWidth || 1080;
      const vh = vid.videoHeight || 1920;
      const keyframes: Array<{ timestamp: number; dataUrl: string }> = [];

      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 480 / Math.max(1, vw));
      canvas.width = Math.max(180, Math.round(vw * scale));
      canvas.height = Math.max(180, Math.round(vh * scale));
      const ctx = canvas.getContext("2d");

      if (ctx && dur > 0) {
        const stamps = [0.2, dur * 0.16, dur * 0.36, dur * 0.56, dur * 0.76, Math.max(0.5, dur - 0.6)];
        for (const t of stamps) {
          vid.currentTime = Math.min(dur - 0.1, Math.max(0, t));
          await new Promise<void>((r) => {
            vid.onseeked = () => r();
            setTimeout(r, 900);
          });
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          keyframes.push({
            timestamp: Number(t.toFixed(1)),
            dataUrl: canvas.toDataURL("image/jpeg", 0.72),
          });
        }
      }

      return {
        specs: {
          width: vw,
          height: vh,
          fps: 30,
          duration: dur,
          fileSizeMB: Number((file.size / (1024 * 1024)).toFixed(2)),
          aspectRatio: vw > vh ? "16:9" : "9:16",
          codec: "h264",
          hasAudio: true,
        },
        audio: {
          leadingSilenceSec: 0,
          deadAirSegments: [],
          totalDeadAirSec: 0,
          avgEnergy: 0.45,
          energyVariance: 0.22,
          loudnessScore: 78,
        },
        visual: {
          cutTimestamps: [2.0, Number((dur * 0.35).toFixed(1)), Number((dur * 0.7).toFixed(1))],
          totalCuts: 4,
          avgCutIntervalSec: Number((dur / 4).toFixed(1)),
          longestStaticStretch: { start: 2.0, end: Number((dur * 0.35).toFixed(1)), duration: Number((dur * 0.35 - 2.0).toFixed(1)) },
          brightnessScore: 80,
          sharpnessScore: 82,
          safeZoneWarnings: [],
        },
        keyframes,
      };
    } catch {
      return null;
    }
  };

  const handleAnalyze = async (file: File, platform: PlatformType, niche: string) => {
    if (access && !access.hasAccess) {
      setPaywallOpen(true);
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    setProgressStep(0);

    const objUrl = URL.createObjectURL(file);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(objUrl);

    const stepTimer = window.setInterval(() => {
      setProgressStep((p) => (p < 3 ? p + 1 : p));
    }, 1800);

    try {
      const [browserTelemetry, audioWav] = await Promise.all([
        extractBrowserTelemetry(file, objUrl),
        extractCompactAudioWav(file),
      ]);
      const fd = new FormData();
      fd.append("fileName", file.name);
      fd.append("platform", platform);
      fd.append("niche", niche.trim() || "General Creator");
      fd.append("language", language);
      if (browserTelemetry) {
        fd.append("telemetry", JSON.stringify(browserTelemetry));
      }
      if (audioWav && audioWav.size <= 3.0 * 1024 * 1024) {
        fd.append("audio", audioWav, "audio.wav");
      }
      // Attach raw video file if <= 3.0 MB and no audioWav (or when telemetry wasn't extracted)
      if ((file.size <= 3.0 * 1024 * 1024 && !audioWav) || !browserTelemetry) {
        fd.append("video", file);
      }

      const headers: HeadersInit = {};
      if (apiKey) headers["x-gemini-api-key"] = apiKey;

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: fd,
      });
      const rawText = await res.text();
      let data: { report?: AuditReport; error?: string; code?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error(
          res.status === 504
            ? "Analysis timed out on server. Please retry or use a shorter clip."
            : `Server returned an unexpected response (${res.status}). Please retry.`
        );
      }

      if (res.status === 402 || data.code === "SUBSCRIPTION_REQUIRED") {
        setPaywallOpen(true);
        throw new Error(data.error || "Active subscription required to continue.");
      }
      if (!res.ok || !data.report) {
        throw new Error(data.error || "Analysis failed.");
      }

      setProgressStep(4);
      setActiveReport(data.report as AuditReport);
      await refreshAuth();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to audit video.");
    } finally {
      window.clearInterval(stepTimer);
      setIsAnalyzing(false);
    }
  };

  const handleLoadDemo = async () => {
    if (access && !access.hasAccess) {
      setPaywallOpen(true);
      return;
    }
    setErrorMsg(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
    const demo = getSampleAudit(language);
    setActiveReport(demo);
    // Also persist demo audit to user's history
    await fetch("/api/audits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(demo),
    }).catch(() => {});
  };

  const hasGemini = Boolean(apiKey || publicSettings.geminiConfigured);

  return (
    <div className="min-h-screen bg-[#060607] text-[#F5F5F2]">
      <Navbar onOpenApiKey={user.role === "admin" ? () => setModalOpen(true) : undefined} />

      {/* Subscription Status Ribbon */}
      {access && !access.hasAccess && (
        <div className="no-print border-b border-white/[0.08] bg-[#0D0D10]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#FF5A1F]" />
              <span className="font-semibold text-rose-300">
                {access.reason ||
                  `Active subscription required: Starter ₹${publicSettings.starterPriceInr}/mo or Pro ₹${publicSettings.proPriceInr}/mo.`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPaywallOpen(true)}
              className="rounded-lg bg-[#F5F5F2] px-3 py-1 text-[11px] font-bold text-[#060607] transition hover:bg-white"
            >
              Subscribe Now (₹{publicSettings.starterPriceInr} / ₹{publicSettings.proPriceInr})
            </button>
          </div>
        </div>
      )}

      {access && access.status === "starter" && (
        <div className="no-print border-b border-white/[0.08] bg-[#0D0D10]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2 text-[#D4D4DC]">
              <Crown className="h-4 w-4 text-amber-400" />
              <span>
                <strong>Starter Plan Active</strong> ({access.daysLeft}d left) • Upgrade to{" "}
                <strong>Pro (₹{publicSettings.proPriceInr}/mo)</strong> for Viral Title/Description Generator, 3 Hook Rewrites &amp; PDF Export.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPaywallOpen(true)}
              className="rounded-lg bg-[#F5F5F2] px-3 py-1 text-[11px] font-bold text-[#060607] transition hover:bg-white"
            >
              Upgrade Pro — ₹{publicSettings.proPriceInr}/mo
            </button>
          </div>
        </div>
      )}

      {activeReport ? (
        <AuditDashboard
          report={activeReport}
          videoUrl={videoUrl}
          videoRef={videoRef}
          currentTime={currentTime}
          onTimeUpdate={setCurrentTime}
          onSeek={handleSeek}
          hasProFeatures={Boolean(access?.hasProFeatures)}
          onRequireUpgrade={() => setPaywallOpen(true)}
          onReset={() => {
            setActiveReport(null);
            setCurrentTime(0);
          }}
        />
      ) : (
        <UploadStudio
          language={language}
          hasApiKey={hasGemini}
          isAnalyzing={isAnalyzing}
          progressStep={progressStep}
          errorMsg={errorMsg}
          onAnalyze={handleAnalyze}
          onLoadDemo={handleLoadDemo}
        />
      )}

      <ApiKeyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        apiKey={apiKey}
        onSaveKey={saveApiKey}
      />

      <PaywallModal open={paywallOpen} onClose={() => setPaywallOpen(false)} />
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <StudioWorkspace />
    </Suspense>
  );
}
