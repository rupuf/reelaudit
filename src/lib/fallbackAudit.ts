import {
  AuditMistake,
  AuditReport,
  CutPlanItem,
  LanguageMode,
  LocalTelemetry,
  PlatformType,
  RetentionPoint,
} from "@/types/audit";

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function buildLocalFallbackAudit(opts: {
  fileName: string;
  platform: PlatformType;
  niche: string;
  language: LanguageMode;
  telemetry: LocalTelemetry;
  warning?: string;
}): AuditReport {
  const { fileName, platform, niche, language, telemetry, warning } = opts;
  const isHi = language === "Hinglish";
  const dur = Math.max(1, telemetry.specs.duration);
  const { audio, visual, specs } = telemetry;

  const isShortForm = platform !== "YouTube Long";
  const mistakes: AuditMistake[] = [];
  const cutPlan: CutPlanItem[] = [];

  // Score calculations grounded strictly in measured telemetry
  let hookScore = 84;
  if (audio.leadingSilenceSec >= 0.6) {
    hookScore -= Math.min(28, Math.round(audio.leadingSilenceSec * 18));
    mistakes.push({
      id: "m-lead-silence",
      timestamp: 0,
      endTimestamp: audio.leadingSilenceSec,
      severity: audio.leadingSilenceSec >= 1.0 ? "critical" : "warning",
      category: "Hook",
      title: isHi
        ? `Start Mein ${audio.leadingSilenceSec}s Khali Silence Hai`
        : `${audio.leadingSilenceSec}s Dead Air Before Opening Line`,
      description: isHi
        ? `Video ke shuru ke ${audio.leadingSilenceSec}s mein koi aawaz detect nahi hui. Reels/Shorts pe viewers 0.8s mein swipe kar dete hain.`
        : `No speech detected in the first ${audio.leadingSilenceSec}s. Short-form feeds punish any silent startup delay.`,
      fix: isHi
        ? `0:00 se ${Math.max(0.1, audio.leadingSilenceSec - 0.1).toFixed(2)}s kaato aur seedha action/bold claim se start karo.`
        : `Trim 0:00–${Math.max(0.1, audio.leadingSilenceSec - 0.1).toFixed(2)}s so dialogue starts immediately on Frame 1.`,
    });
    cutPlan.push({
      startSec: 0,
      endSec: Number(Math.max(0.1, audio.leadingSilenceSec - 0.08).toFixed(2)),
      action: "Trim Silence",
      reason: isHi ? "Hook delay khatam karne ke liye opening silence kaato." : "Eliminate dead startup air so hook hits on Frame 1.",
    });
  }

  // First cut timing check
  const firstCut = visual.cutTimestamps[0] ?? dur;
  if (isShortForm && firstCut > 4.2) {
    hookScore -= 10;
    mistakes.push({
      id: "m-slow-first-cut",
      timestamp: 0,
      endTimestamp: firstCut,
      severity: "warning",
      category: "Pacing",
      title: isHi
        ? `Pehla Visual Cut ${firstCut.toFixed(1)}s Baad Aaya`
        : `First Scene Change Delayed Until ${firstCut.toFixed(1)}s`,
      description: isHi
        ? `Shuru ke 3 seconds mein koi visual reset/zoom detect nahi hua.`
        : `No strong visual scene cut or punch-in detected inside the crucial 0-3s hook window.`,
      fix: isHi
        ? `1.8s–2.5s ke beech 1.15x zoom punch-in ya koi B-roll/icon pop-in lagao.`
        : `Insert a 1.15x punch-in zoom, B-roll cut, or motion card around 1.8s–2.5s.`,
    });
  }

  // Retention & cut rhythm
  let retentionScore = 82;
  if (audio.deadAirSegments.length > 0) {
    retentionScore -= Math.min(24, Math.round(audio.totalDeadAirSec * 5.5));
    audio.deadAirSegments.slice(0, 4).forEach((seg, idx) => {
      if (seg.start < 0.2) return;
      mistakes.push({
        id: `m-dead-${idx}`,
        timestamp: seg.start,
        endTimestamp: seg.end,
        severity: seg.duration >= 1.4 ? "critical" : "warning",
        category: "Audio",
        title: isHi
          ? `${fmtTime(seg.start)} Pe ${seg.duration}s Ka Pause / Dead Air`
          : `${seg.duration}s Dead Air Pause at ${fmtTime(seg.start)}`,
        description: isHi
          ? `${fmtTime(seg.start)} se ${fmtTime(seg.end)} tak aawaz threshold se neeche rahi, jisse video slow lag sakta hai.`
          : `Audio energy drops to near-silence from ${fmtTime(seg.start)} to ${fmtTime(seg.end)}, creating an unnecessary pacing lull.`,
        fix: isHi
          ? `Is silence ko trim karke 0.18s natural breath gap rakho.`
          : `Cut this pause down to a crisp 0.18s breath transition.`,
      });
      cutPlan.push({
        startSec: seg.start,
        endSec: seg.end,
        action: "Trim Silence",
        reason: isHi ? `${seg.duration}s pause hata ke tight flow banao.` : `Remove ${seg.duration}s dead air to tighten delivery.`,
      });
    });
  }

  const staticLimit = isShortForm ? 4.5 : 8.5;
  if (visual.longestStaticStretch.duration > staticLimit) {
    retentionScore -= Math.min(24, Math.round((visual.longestStaticStretch.duration - staticLimit) * 3.2));
    const ls = visual.longestStaticStretch;
    mistakes.push({
      id: "m-static-stretch",
      timestamp: ls.start,
      endTimestamp: ls.end,
      severity: ls.duration > staticLimit * 1.6 ? "critical" : "warning",
      category: "Pacing",
      title: isHi
        ? `${ls.duration}s Bina Visual Change Ka Static Shot`
        : `${ls.duration}s Static Shot Without Visual Reset`,
      description: isHi
        ? `${fmtTime(ls.start)} se ${fmtTime(ls.end)} tak screen pe koi major cut/B-roll nahi mila.`
        : `No major visual scene change detected between ${fmtTime(ls.start)} and ${fmtTime(ls.end)}.`,
      fix: isHi
        ? `Har 2.5–3.5s pe 1.12x zoom, motion card, ya B-roll overlay daal ke viewer ki nazar reset karo.`
        : `Break this stretch every 2.5–3.5s with a subtle zoom punch-in, B-roll cutaway, or floating card.`,
    });
    cutPlan.push({
      startSec: Number((ls.start + ls.duration * 0.4).toFixed(2)),
      endSec: Number((ls.start + ls.duration * 0.85).toFixed(2)),
      action: "Insert B-Roll",
      reason: isHi ? "Lamba static segment todne ke liye visual/zoom add karo." : "Break long static stretch to stop mid-video drop-off.",
    });
  }

  // Audio/Visual checks
  const avScore = Math.round((audio.loudnessScore * 0.45 + visual.brightnessScore * 0.3 + visual.sharpnessScore * 0.25));
  if (visual.brightnessScore < 75) {
    mistakes.push({
      id: "m-lighting",
      timestamp: Number((dur * 0.2).toFixed(1)),
      severity: "warning",
      category: "Visual",
      title: isHi ? "Lighting / Exposure Thoda Low Ya Uneven Hai" : "Lighting / Exposure Slightly Suboptimal",
      description: isHi
        ? `Frame brightness score ${visual.brightnessScore}/100 hai — face aur subject pe thoda aur key light chahiye.`
        : `Measured average frame brightness scored ${visual.brightnessScore}/100; increasing contrast/exposure will improve thumb-stop quality.`,
      fix: isHi
        ? `Editing mein subtle +5% brightness & skin-safe warm contrast curve add karo.`
        : `Apply a subtle +5% midtone lift and clean S-curve grade during export.`,
    });
  }

  if (specs.aspectRatio === "9:16" && visual.safeZoneWarnings.length > 0) {
    mistakes.push({
      id: "m-safezone",
      timestamp: Number((dur * 0.35).toFixed(1)),
      severity: "tip",
      category: "Safe Zone",
      title: isHi ? "9:16 Safe-Zone Edge Activity Detect Hui" : "Visual Clutter Detected Inside 9:16 HUD Zones",
      description: isHi
        ? `Video ke bottom/right edges (${visual.safeZoneWarnings.join(", ")}) mein high detail detect hui — yahan Reels/Shorts ke Like, Comment aur Caption overlay aate hain.`
        : `Significant edge detail detected in ${visual.safeZoneWarnings.join(", ")}, where Reels/Shorts UI icons overlap.`,
      fix: isHi
        ? `Player ke upar 'Safe-Zone Overlay' ON karke check karo ki text x:70..930 aur y:210..1460 ke andar rahe.`
        : `Toggle the Safe-Zone Overlay in the player to keep all captions and badges inside x:70..930, y:210..1460.`,
    });
  }

  if (specs.fps < 50 && isShortForm) {
    mistakes.push({
      id: "m-fps",
      timestamp: 0,
      severity: "tip",
      category: "Visual",
      title: isHi ? `Source Video ${specs.fps} fps Hai` : `Exported at ${specs.fps} fps`,
      description: isHi
        ? `60fps motion graphics aur crisp exports Reels feed mein zyada smooth lagte hain.`
        : `Motion graphics and rapid B-roll cuts appear noticeably smoother at 60fps on mobile feeds.`,
      fix: isHi
        ? `Final edit ko 1080×1920 60fps aur high bitrate (CRF 15) pe render karo.`
        : `Render final master at 1080×1920 60fps using CRF 14–16.`,
    });
  }

  hookScore = Math.max(25, Math.min(96, hookScore));
  retentionScore = Math.max(25, Math.min(96, retentionScore));
  const viralChance = Math.max(25, Math.min(96, Math.round(hookScore * 0.38 + retentionScore * 0.37 + avScore * 0.25)));

  // Retention curve across 7 points
  const fracs = [0, 0.1, 0.25, 0.45, 0.65, 0.85, 1.0];
  let curRet = 100;
  const retentionCurve: RetentionPoint[] = fracs.map((f, idx) => {
    const tSec = Number((dur * f).toFixed(1));
    const bench = Math.round(100 - f * (isShortForm ? 54 : 62));
    if (idx === 1) {
      curRet -= audio.leadingSilenceSec >= 0.8 ? 28 : 19;
    } else if (idx > 1) {
      const hasStaticNear = visual.longestStaticStretch.duration > staticLimit && tSec >= visual.longestStaticStretch.start && tSec <= visual.longestStaticStretch.end;
      curRet -= hasStaticNear ? 12 : 7;
    }
    const clamped = Math.max(18, Math.min(100, Math.round(curRet)));
    return {
      timeSec: tSec,
      label: fmtTime(tSec),
      retention: clamped,
      benchmark: bench,
      isDrop: idx > 0 && clamped < bench - 4,
    };
  });

  const verdict =
    viralChance >= 82
      ? "Viral Ready"
      : viralChance >= 68
        ? "Strong Potential"
        : viralChance >= 52
          ? "Needs Hook Fix"
          : "High Drop Risk";

  const strengths: string[] = [];
  if (audio.leadingSilenceSec < 0.45) {
    strengths.push(isHi ? "Shuruwat mein zero dead silence — audio turant kick-in karta hai." : "Immediate vocal start with minimal dead startup air.");
  }
  if (visual.avgCutIntervalSec > 0 && visual.avgCutIntervalSec <= 4.2) {
    strengths.push(isHi ? `Fast average visual pacing (~${visual.avgCutIntervalSec}s per cut).` : `Engaging average visual pacing (~${visual.avgCutIntervalSec}s between scene cuts).`);
  }
  if (visual.brightnessScore >= 85) {
    strengths.push(isHi ? `Exposure aur lighting balanced hai (${visual.brightnessScore}/100).` : `Clean, well-exposed lighting across sampled frames (${visual.brightnessScore}/100).`);
  }
  if (strengths.length === 0) {
    strengths.push(isHi ? `Uploaded media format (${specs.aspectRatio}, ${specs.width}×${specs.height}) cleanly analyze hua.` : `Clean source capture (${specs.aspectRatio}, ${specs.width}×${specs.height}) ready for retention polish.`);
  }

  const priorityFixes = mistakes.slice(0, 3).map((m) => m.fix);
  if (priorityFixes.length === 0) {
    priorityFixes.push(isHi ? "Har 3 sec pe visual card ya subtle zoom add karke hook aur sharp banao." : "Add subtle motion callouts every 3 seconds to maximize completion rate.");
  }

  return {
    id: `local-${Date.now()}`,
    createdAt: new Date().toISOString(),
    fileName,
    platform,
    niche,
    language,
    engine: "local",
    warning,
    overallVerdict: verdict,
    summary: isHi
      ? `ReelAudit Signal Engine ne ${dur}s (${specs.width}×${specs.height}, ${specs.fps}fps) video check kiya: ${visual.totalCuts} scene cuts aur ${audio.totalDeadAirSec}s total dead air mila. Pehle ${Math.min(3, mistakes.length)} fixes apply karke viral potential boost kiya ja sakta hai.`
      : `ReelAudit Signal Engine inspected your ${dur}s (${specs.width}×${specs.height}, ${specs.fps}fps) video, detecting ${visual.totalCuts} visual scene cuts and ${audio.totalDeadAirSec}s of total dead air. Applying the highlighted trim and pacing fixes can substantially lift completion rate.`,
    scores: {
      viralChance,
      hookScore,
      retentionScore,
      audioVisualScore: avScore,
    },
    radar: [
      { axis: "0-3s Hook", score: hookScore, fullMark: 100 },
      { axis: "Cut Pacing", score: retentionScore, fullMark: 100 },
      { axis: "Voice Energy", score: audio.loudnessScore, fullMark: 100 },
      { axis: "Lighting", score: visual.brightnessScore, fullMark: 100 },
      { axis: "Sharpness", score: visual.sharpnessScore, fullMark: 100 },
      { axis: "Safe Zones", score: visual.safeZoneWarnings.length > 0 ? 72 : 92, fullMark: 100 },
    ],
    strengths,
    priorityFixes,
    mistakes,
    retentionCurve,
    hookRewrites: isHi
      ? [
          {
            style: "Curiosity Open Loop",
            hookText: `${niche} mein 90% log ye galti karte hain — aaj exact fix dekho sirf 30 seconds mein.`,
            visualDirection: "Seedha 1.15x close-up zoom + 0.3s pe bold keyword pop.",
            whyItWorks: "Open curiosity loop viewer ko payoff dekhne ke liye rokta hai.",
          },
          {
            style: "Direct Result First",
            hookText: `Agar aapko ${niche} mein fast results chahiye, toh ye step skip mat karna.`,
            visualDirection: "Pehle 1.5s mein end result / preview dikhao phir explanation start karo.",
            whyItWorks: "Proof pehle dikhane se trust aur watch time badhta hai.",
          },
          {
            style: "Pattern Interrupt Contrarian",
            hookText: `Purana tareeka chhodo — ab ${niche} ka ye naya workflow sabse fast kaam karta hai.`,
            visualDirection: "Red 'STOP' stamp + whoosh SFX aur split-screen visual.",
            whyItWorks: "Visual shock aur contrarian angle scroll rukwata hai.",
          },
        ]
      : [
          {
            style: "Curiosity Open Loop",
            hookText: `90% of creators in ${niche} miss this simple detail — here is how to fix it fast.`,
            visualDirection: "Open tight at 1.15x zoom + pop power keyword at 0.3s.",
            whyItWorks: "Creates an immediate knowledge gap that keeps cold viewers watching.",
          },
          {
            style: "Result-First Cold Open",
            hookText: `Watch how this single ${niche} tweak changes the result in under 30 seconds.`,
            visualDirection: "Show the finished outcome in frames 0-1.5s before explaining steps.",
            whyItWorks: "Proof first eliminates skepticism and boosts 3-second hold rate.",
          },
          {
            style: "Contrarian Callout",
            hookText: `Stop doing ${niche} the slow way—use this cleaner workflow instead.`,
            visualDirection: "Bold stamp transition + subtle bass thud SFX on Frame 1.",
            whyItWorks: "Direct pattern interrupt stops autopilot scrolling.",
          },
        ],
    cutPlan: cutPlan.length > 0
      ? cutPlan
      : [
          {
            startSec: 0,
            endSec: Number(Math.min(dur, 2.5).toFixed(1)),
            action: "Tighten Hook",
            reason: isHi ? "First 2.5s mein text/motion hook overlay add karo." : "Add bold motion visual in the opening 2.5s.",
          },
        ],
    seo: {
      titles: isHi
        ? [
            `${niche} Mein Viral Hone Ka Sahi Tareeka!`,
            `Ye Galti Mat Karna (${niche} Guide)`,
            `${niche} Secret Workflow Jo Kaam Karta Hai`,
          ]
        : [
            `The Fastest ${niche} Workflow You Should Try Today`,
            `Stop Making This Common ${niche} Mistake`,
            `How to Upgrade Your ${niche} Content in Minutes`,
          ],
      caption: isHi
        ? `${niche} se related ye step-by-step breakdown save kar lo!\n\nAapko full guide chahiye toh neeche "GUIDE" comment kar do.`
        : `Save this ${niche} breakdown before your next upload!\n\nComment "GUIDE" below and I'll share the complete checklist.`,
      hashtags: [
        `#${niche.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
        "#reelaudit",
        "#contentcreator",
        "#videotips",
        "#reelsgrowth",
      ],
      thumbnailIdea: isHi
        ? "Close-up expressive face + 3 words bold hook text + high-contrast arrow highlighting the main subject."
        : "Expressive close-up + 3-word bold contrast headline + visual proof inset card.",
      ctaKeyword: "GUIDE",
    },
    telemetry,
  };
}
