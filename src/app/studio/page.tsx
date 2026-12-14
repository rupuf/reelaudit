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
      const fd = new FormData();
      fd.append("video", file);
      fd.append("platform", platform);
      fd.append("niche", niche);
      fd.append("language", language);

      const headers: HeadersInit = {};
      if (apiKey) headers["x-gemini-api-key"] = apiKey;

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: fd,
      });
      const data = await res.json();

      if (res.status === 402 || data.code === "SUBSCRIPTION_REQUIRED") {
        setPaywallOpen(true);
        throw new Error(data.error || "Trial ended — please upgrade to continue.");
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

      {/* Trial / Subscription Status Ribbon */}
      {access && access.status !== "admin" && access.status !== "pro" && (
        <div className="no-print border-b border-white/[0.08] bg-[#0D0D10]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2">
              <Crown
                className={`h-4 w-4 ${access.hasAccess ? "text-amber-400" : "text-rose-400"}`}
              />
              {access.hasAccess ? (
                <span className="text-[#D4D4DC]">
                  <strong>{access.daysLeft}d Trial Left</strong> ({access.hoursLeft}h remaining) •{" "}
                  Used <strong>{access.auditsUsed}</strong> of {access.trialLimit} trial audits
                </span>
              ) : (
                <span className="font-semibold text-rose-300">
                  {access.reason || "Free trial ended. Upgrade to unlock unlimited monthly audits."}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPaywallOpen(true)}
              className="rounded-lg bg-[#F5F5F2] px-3 py-1 text-[11px] font-bold text-[#060607] transition hover:bg-white"
            >
              Upgrade to Pro — ₹{publicSettings.monthlyPriceInr}/mo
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
