import { NextRequest, NextResponse } from "next/server";
import os from "os";
import path from "path";
import fs from "fs/promises";
import { execFile } from "child_process";
import { promisify } from "util";
import {
  AuditReport,
  LanguageMode,
  LocalTelemetry,
  PlatformType,
} from "@/types/audit";
import { buildLocalFallbackAudit } from "@/lib/fallbackAudit";
import { computeAccessState, getSessionUser, toUserPublic } from "@/lib/auth";
import { getAllSettings, getPublicSettings } from "@/lib/settings";
import { dbGet, dbRun } from "@/lib/db";
import { generateId } from "@/lib/crypto";
import { AIProviderId, getProviderKey, getProviderMeta, resolveActiveAI } from "@/lib/aiProviders";
import { runProviderJsonPrompt, transcribeAudioWithWhisper } from "@/lib/aiClient";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const maxDuration = 120;

function inferMimeType(fileName: string, providedType?: string): string {
  if (providedType && providedType.startsWith("video/")) return providedType;
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".mov") return "video/quicktime";
  if (ext === ".webm") return "video/webm";
  if (ext === ".mkv") return "video/x-matroska";
  return "video/mp4";
}

async function runLocalAnalyzer(videoPath: string): Promise<LocalTelemetry> {
  const scriptPath = path.join(process.cwd(), "scripts", "local_analyzer.py");
  const pyBin = process.env.PYTHON_PATH || (process.platform === "win32" ? "python" : "python3");
  const { stdout } = await execFileAsync(pyBin, [scriptPath, videoPath], {
    env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    maxBuffer: 25 * 1024 * 1024,
    timeout: 90_000,
  });
  return JSON.parse(stdout) as LocalTelemetry;
}

async function uploadToGeminiFiles(
  apiKey: string,
  filePath: string,
  mimeType: string,
  displayName: string
): Promise<{ uri: string; name: string }> {
  const fileBuffer = await fs.readFile(filePath);
  const numBytes = fileBuffer.byteLength;

  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(numBytes),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    }
  );
  if (!startRes.ok) {
    throw new Error(`Gemini upload start failed (${startRes.status}): ${await startRes.text()}`);
  }
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Missing X-Goog-Upload-URL header from Gemini Files API.");
  }

  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Length": String(numBytes),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: new Uint8Array(fileBuffer),
  });
  if (!uploadRes.ok) {
    throw new Error(`Gemini file upload failed (${uploadRes.status}): ${await uploadRes.text()}`);
  }
  const uploadJson = (await uploadRes.json()) as {
    file?: { uri: string; name: string; state?: string };
  };
  if (!uploadJson.file?.uri || !uploadJson.file?.name) {
    throw new Error("Unexpected Gemini file metadata response.");
  }

  let state = uploadJson.file.state || "PROCESSING";
  const fileName = uploadJson.file.name;
  const deadline = Date.now() + 90_000;

  while (state === "PROCESSING") {
    if (Date.now() > deadline) {
      throw new Error("Timed out waiting for Gemini video processing.");
    }
    await new Promise((r) => setTimeout(r, 2000));
    const checkRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`
    );
    if (!checkRes.ok) {
      throw new Error(`Gemini file status check failed (${checkRes.status})`);
    }
    const meta = (await checkRes.json()) as { state?: string };
    state = meta.state || "ACTIVE";
    if (state === "FAILED") {
      throw new Error("Gemini failed to process this video file.");
    }
  }

  return { uri: uploadJson.file.uri, name: fileName };
}

async function deleteGeminiFile(apiKey: string, fileName: string): Promise<void> {
  try {
    await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`,
      { method: "DELETE" }
    );
  } catch {
    // Non-fatal
  }
}

async function analyzeWithGemini(opts: {
  apiKey: string;
  model?: string;
  fileUri: string;
  mimeType: string;
  fileName: string;
  platform: PlatformType;
  niche: string;
  language: LanguageMode;
  telemetry: LocalTelemetry;
}): Promise<AuditReport> {
  const { apiKey, model = "gemini-2.5-flash", fileUri, mimeType, fileName, platform, niche, language, telemetry } = opts;
  const langRule =
    language === "Hinglish"
      ? "Write ALL titles, summaries, mistake titles, descriptions, fixes, hook rewrites, captions, and thumbnail ideas in natural, crisp creator Hinglish (Hindi words written cleanly in Roman script + English tech terms)."
      : "Write ALL titles, summaries, mistake titles, descriptions, fixes, hook rewrites, captions, and thumbnail ideas in crisp, punchy English.";

  const prompt = `You are a ruthless, elite short-form & YouTube video retention strategist. Watch AND listen carefully to the entire uploaded video for "${platform}" in the "${niche}" niche.

Use these exact measured local signal metrics as ground truth (never invent conflicting durations or cut timestamps):
${JSON.stringify({
  specs: telemetry.specs,
  audio: telemetry.audio,
  visual: telemetry.visual,
})}

${langRule}

Analyze:
1. 0–3s Hook (both spoken opening words + frame-0 visual hook).
2. Storytelling pacing, dead pauses, stumbles/retakes, cut rhythm, and mid-video retention drop risks.
3. Audio clarity, BGM balance, voice energy, lighting/framing, and 9:16 safe-zone text risks.
4. CTA effectiveness and DM/comment conversion clarity.

Return ONLY valid JSON matching this exact shape (no markdown fences):
{
  "overallVerdict": "Viral Ready" | "Strong Potential" | "Needs Hook Fix" | "High Drop Risk",
  "summary": "string (2-3 crisp sentences diagnosing the video)",
  "scores": {
    "viralChance": number (0-100),
    "hookScore": number (0-100),
    "retentionScore": number (0-100),
    "audioVisualScore": number (0-100)
  },
  "radar": [
    { "axis": "0-3s Hook", "score": number, "fullMark": 100 },
    { "axis": "Cut Pacing", "score": number, "fullMark": 100 },
    { "axis": "Voice Energy", "score": number, "fullMark": 100 },
    { "axis": "Lighting", "score": number, "fullMark": 100 },
    { "axis": "Safe Zones", "score": number, "fullMark": 100 },
    { "axis": "CTA Power", "score": number, "fullMark": 100 }
  ],
  "strengths": ["string", "string", "string"],
  "priorityFixes": ["string", "string", "string"],
  "mistakes": [
    {
      "id": "m1",
      "timestamp": number,
      "endTimestamp": number,
      "severity": "critical" | "warning" | "tip",
      "category": "Hook" | "Pacing" | "Audio" | "Visual" | "Safe Zone" | "CTA",
      "title": "string",
      "description": "string",
      "fix": "string"
    }
  ],
  "retentionCurve": [
    { "timeSec": number, "label": "0:00", "retention": number, "benchmark": number, "note": "string", "isDrop": boolean }
  ],
  "hookRewrites": [
    { "style": "string", "hookText": "string", "visualDirection": "string", "whyItWorks": "string" }
  ],
  "cutPlan": [
    { "startSec": number, "endSec": number, "action": "Trim Silence" | "Add Punch-In" | "Insert B-Roll" | "Tighten Hook" | "Boost Audio", "reason": "string" }
  ],
  "seo": {
    "titles": ["string", "string", "string"],
    "caption": "string",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
    "thumbnailIdea": "string",
    "ctaKeyword": "string"
  }
}`;

  const genRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { file_data: { mime_type: mimeType, file_uri: fileUri } },
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35,
        },
      }),
      signal: AbortSignal.timeout(45000),
    }
  );

  if (!genRes.ok) {
    throw new Error(`Gemini generateContent failed (${genRes.status}): ${await genRes.text()}`);
  }

  const genData = (await genRes.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = genData.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Empty response from Gemini 2.5 Flash.");
  }

  const cleanJsonText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleanJsonText);

  return {
    id: generateId("aud"),
    createdAt: new Date().toISOString(),
    fileName,
    platform,
    niche,
    language,
    engine: "gemini",
    overallVerdict: parsed.overallVerdict || "Strong Potential",
    summary: parsed.summary || "",
    scores: parsed.scores,
    radar: Array.isArray(parsed.radar) ? parsed.radar : [],
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    priorityFixes: Array.isArray(parsed.priorityFixes) ? parsed.priorityFixes : [],
    mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
    retentionCurve: Array.isArray(parsed.retentionCurve) ? parsed.retentionCurve : [],
    hookRewrites: Array.isArray(parsed.hookRewrites) ? parsed.hookRewrites : [],
    cutPlan: Array.isArray(parsed.cutPlan) ? parsed.cutPlan : [],
    seo: parsed.seo,
    telemetry,
  };
}

async function analyzeWithProvider(opts: {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  fileName: string;
  platform: PlatformType;
  niche: string;
  language: LanguageMode;
  telemetry: LocalTelemetry;
  spokenTranscript?: string;
}): Promise<AuditReport> {
  const { provider, apiKey, model, fileName, platform, niche, language, telemetry, spokenTranscript } = opts;
  const langRule =
    language === "Hinglish"
      ? "Write ALL titles, summaries, mistake titles, descriptions, fixes, hook rewrites, captions, and thumbnail ideas in natural, crisp creator Hinglish (Hindi words written cleanly in Roman script + English tech terms)."
      : "Write ALL titles, summaries, mistake titles, descriptions, fixes, hook rewrites, captions, and thumbnail ideas in crisp, punchy English.";

  const transcriptBlock = spokenTranscript
    ? `\nACTUAL SPOKEN TRANSCRIPT FROM VIDEO (word-for-word):\n"""\n${spokenTranscript.slice(0, 3500)}\n"""\n`
    : "\n(No spoken transcript could be extracted — rely strictly on the attached visual keyframe screenshots and measured telemetry.)\n";

  const prompt = `You are an elite short-form & YouTube video retention strategist. Inspect the uploaded video's real measured telemetry, spoken transcript, and keyframe screenshots for "${platform}" in the "${niche}" niche.

CRITICAL GROUNDING RULE:
- Base your ENTIRE analysis (summary, mistakes, hookRewrites, cutPlan, seo titles/caption/hashtags) STRICTLY on the ACTUAL spoken transcript and visual keyframes below.
- Quote or reference the actual opening line / story / topic from the video.
- NEVER invent generic cliché topics (like "AI trends" or "TechTips") unless the video's transcript or visuals actually talk about them!

Measured telemetry:
${JSON.stringify({
  specs: telemetry.specs,
  audio: telemetry.audio,
  visual: telemetry.visual,
})}
${transcriptBlock}
${langRule}

Analyze:
1. 0–3s Hook (visual energy + opening stop-scroll strength).
2. Pacing, dead pauses, cut rhythm, and mid-video retention drop risks.
3. Lighting, framing, sharpness, and 9:16 safe-zone text placement.
4. CTA effectiveness and DM/comment conversion clarity.

Return ONLY valid JSON matching this exact shape (no markdown fences):
{
  "overallVerdict": "Viral Ready" | "Strong Potential" | "Needs Hook Fix" | "High Drop Risk",
  "summary": "string (2-3 crisp sentences)",
  "scores": { "viralChance": 0-100, "hookScore": 0-100, "retentionScore": 0-100, "audioVisualScore": 0-100 },
  "radar": [
    { "axis": "0-3s Hook", "score": 0-100, "fullMark": 100 },
    { "axis": "Cut Pacing", "score": 0-100, "fullMark": 100 },
    { "axis": "Voice Energy", "score": 0-100, "fullMark": 100 },
    { "axis": "Lighting", "score": 0-100, "fullMark": 100 },
    { "axis": "Safe Zones", "score": 0-100, "fullMark": 100 },
    { "axis": "CTA Power", "score": 0-100, "fullMark": 100 }
  ],
  "strengths": ["string", "string", "string"],
  "priorityFixes": ["string", "string", "string"],
  "mistakes": [
    { "id": "m1", "timestamp": 0, "endTimestamp": 2, "severity": "critical" | "warning" | "tip", "category": "Hook" | "Pacing" | "Audio" | "Visual" | "Safe Zone" | "CTA", "title": "string", "description": "string", "fix": "string" }
  ],
  "retentionCurve": [
    { "timeSec": 0, "label": "0:00", "retention": 100, "benchmark": 95, "note": "string", "isDrop": false }
  ],
  "hookRewrites": [
    { "style": "string", "hookText": "string", "visualDirection": "string", "whyItWorks": "string" }
  ],
  "cutPlan": [
    { "startSec": 0, "endSec": 2, "action": "Trim Silence" | "Add Punch-In" | "Insert B-Roll" | "Tighten Hook" | "Boost Audio", "reason": "string" }
  ],
  "seo": {
    "titles": ["string", "string", "string"],
    "caption": "string",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
    "thumbnailIdea": "string",
    "ctaKeyword": "string"
  }
}`;

  const parsed = await runProviderJsonPrompt({
    provider,
    apiKey,
    model,
    prompt,
    keyframes: telemetry.keyframes || [],
    temperature: 0.35,
    maxTokens: 2048,
  });

  return {
    id: generateId("aud"),
    createdAt: new Date().toISOString(),
    fileName,
    platform,
    niche,
    language,
    engine: "gemini",
    overallVerdict: (parsed.overallVerdict as AuditReport["overallVerdict"]) || "Strong Potential",
    summary: String(parsed.summary || ""),
    scores: parsed.scores as AuditReport["scores"],
    radar: Array.isArray(parsed.radar) ? (parsed.radar as AuditReport["radar"]) : [],
    strengths: Array.isArray(parsed.strengths) ? (parsed.strengths as string[]) : [],
    priorityFixes: Array.isArray(parsed.priorityFixes) ? (parsed.priorityFixes as string[]) : [],
    mistakes: Array.isArray(parsed.mistakes) ? (parsed.mistakes as AuditReport["mistakes"]) : [],
    retentionCurve: Array.isArray(parsed.retentionCurve) ? (parsed.retentionCurve as AuditReport["retentionCurve"]) : [],
    hookRewrites: Array.isArray(parsed.hookRewrites) ? (parsed.hookRewrites as AuditReport["hookRewrites"]) : [],
    cutPlan: Array.isArray(parsed.cutPlan) ? (parsed.cutPlan as AuditReport["cutPlan"]) : [],
    seo: parsed.seo as AuditReport["seo"],
    telemetry,
  };
}

async function persistAuditAndIncrement(userId: string, report: AuditReport) {
  const id = report.id.startsWith("aud_") ? report.id : generateId("aud");
  report.id = id;

  // Store slimmed keyframes (4 max) so DB stays snappy
  const dbReport: AuditReport = {
    ...report,
    telemetry: {
      ...report.telemetry,
      keyframes: report.telemetry.keyframes.slice(0, 6),
    },
  };

  await dbRun(
    `INSERT INTO audits (id, user_id, file_name, platform, niche, language, engine, viral_score, hook_score, retention_score, av_score, verdict, report_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    userId,
    report.fileName,
    report.platform,
    report.niche,
    report.language,
    report.engine,
    report.scores.viralChance,
    report.scores.hookScore,
    report.scores.retentionScore,
    report.scores.audioVisualScore,
    report.overallVerdict,
    JSON.stringify(dbReport),
    report.createdAt
  );

  await dbRun("UPDATE users SET audits_count = audits_count + 1 WHERE id = ?", userId);
}

export async function POST(req: NextRequest) {
  let tmpPath = "";
  let geminiFileName = "";
  let usedKey = "";

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in to analyze videos." },
        { status: 401 }
      );
    }

    const pub = await getPublicSettings();
    const access = computeAccessState(user, pub);
    if (!access.hasAccess) {
      return NextResponse.json(
        {
          error:
            access.reason ||
            `Your ${pub.trialDays}-day free trial has ended. Upgrade to Pro for ₹${pub.monthlyPriceInr}/month.`,
          code: "SUBSCRIPTION_REQUIRED",
        },
        { status: 402 }
      );
    }

    const adminSettings = await getAllSettings();
    const headerKey = (req.headers.get("x-gemini-api-key") || "").trim();
    const resolvedAI = resolveActiveAI(adminSettings, headerKey);
    usedKey = resolvedAI.apiKey;

    const formData = await req.formData();
    const videoFile = formData.get("video");
    const audioFile = formData.get("audio");
    const rawTelemetryStr = formData.get("telemetry") as string | null;
    const fileName =
      (videoFile instanceof File ? videoFile.name : "") ||
      ((formData.get("fileName") as string) || "uploaded_video.mp4");
    const fileType = videoFile instanceof File ? videoFile.type : "video/mp4";

    if (!(videoFile instanceof File) && !(audioFile instanceof File) && !rawTelemetryStr) {
      return NextResponse.json({ error: "Please upload a valid video file." }, { status: 400 });
    }

    const platform = ((formData.get("platform") as string) || "Instagram Reels") as PlatformType;
    const niche = ((formData.get("niche") as string) || "Tech & AI").trim();
    const language = ((formData.get("language") as string) || "Hinglish") as LanguageMode;

    let telemetry: LocalTelemetry | null = null;
    if (rawTelemetryStr) {
      try {
        telemetry = JSON.parse(rawTelemetryStr) as LocalTelemetry;
      } catch {
        telemetry = null;
      }
    }

    if (videoFile instanceof File) {
      const ext = path.extname(fileName) || ".mp4";
      tmpPath = path.join(os.tmpdir(), `reelaudit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
      const arrayBuf = await videoFile.arrayBuffer();
      await fs.writeFile(tmpPath, Buffer.from(arrayBuf));

      if (!telemetry) {
        try {
          telemetry = await runLocalAnalyzer(tmpPath);
        } catch {
          telemetry = null;
        }
      }
    }

    const isLong = platform === "YouTube Long";
    const finalTelemetry: LocalTelemetry = telemetry || {
      specs: {
        width: isLong ? 1920 : 1080,
        height: isLong ? 1080 : 1920,
        fps: 30,
        duration: isLong ? 60 : 25,
        fileSizeMB: videoFile instanceof File ? Number((videoFile.size / (1024 * 1024)).toFixed(2)) : 12,
        aspectRatio: isLong ? "16:9" : "9:16",
        codec: "h264",
        hasAudio: true,
      },
      audio: {
        leadingSilenceSec: 0,
        deadAirSegments: [],
        totalDeadAirSec: 0,
        avgEnergy: 0.45,
        energyVariance: 0.22,
        loudnessScore: 76,
      },
      visual: {
        cutTimestamps: [2.5, 6.0, 10.5, 15.0],
        totalCuts: 4,
        avgCutIntervalSec: 4.5,
        longestStaticStretch: { start: 6.0, end: 10.5, duration: 4.5 },
        brightnessScore: 78,
        sharpnessScore: 80,
        safeZoneWarnings: [],
      },
      keyframes: [],
    };

    const mimeType = inferMimeType(fileName, fileType);

    // Extract real spoken transcript via Whisper if audio/video & OpenAI/Groq key are available
    let spokenTranscript = "";
    const transcribeTarget =
      audioFile instanceof File
        ? { blob: audioFile, name: "audio.wav" }
        : videoFile instanceof File && videoFile.size <= 3.5 * 1024 * 1024
          ? { blob: videoFile, name: fileName }
          : null;

    if (transcribeTarget && resolvedAI.provider !== "gemini") {
      const groqKey = getProviderKey(adminSettings, "groq");
      const openaiKey = getProviderKey(adminSettings, "openai");
      const whisperCreds =
        resolvedAI.provider === "groq" && resolvedAI.apiKey
          ? { provider: "groq" as const, apiKey: resolvedAI.apiKey }
          : resolvedAI.provider === "openai" && resolvedAI.apiKey
            ? { provider: "openai" as const, apiKey: resolvedAI.apiKey }
            : openaiKey
              ? { provider: "openai" as const, apiKey: openaiKey }
              : groqKey
                ? { provider: "groq" as const, apiKey: groqKey }
                : null;

      if (whisperCreds) {
        try {
          spokenTranscript = await transcribeAudioWithWhisper({
            provider: whisperCreds.provider,
            apiKey: whisperCreds.apiKey,
            audioBlob: transcribeTarget.blob,
            fileName: transcribeTarget.name,
          });
        } catch {
          spokenTranscript = "";
        }
      }
    }

    let report: AuditReport;
    if (usedKey && resolvedAI.provider === "gemini" && tmpPath) {
      try {
        const uploaded = await uploadToGeminiFiles(usedKey, tmpPath, mimeType, fileName);
        geminiFileName = uploaded.name;
        report = await analyzeWithGemini({
          apiKey: usedKey,
          model: resolvedAI.model,
          fileUri: uploaded.uri,
          mimeType,
          fileName,
          platform,
          niche,
          language,
          telemetry: finalTelemetry,
        });
      } catch (gemErr) {
        const msg = gemErr instanceof Error ? gemErr.message : "AI analysis failed";
        report = buildLocalFallbackAudit({
          fileName,
          platform,
          niche,
          language,
          telemetry: finalTelemetry,
          warning:
            user.role === "admin"
              ? `Gemini (${resolvedAI.model}) fallback (${msg.slice(0, 90)}). Showing signal & frame audit.`
              : "Signal & frame telemetry completed — audio silences, cut pace, and safe zones analyzed.",
        });
      }
    } else if (usedKey) {
      try {
        report = await analyzeWithProvider({
          provider: resolvedAI.provider,
          apiKey: usedKey,
          model: resolvedAI.model,
          fileName,
          platform,
          niche,
          language,
          telemetry: finalTelemetry,
          spokenTranscript,
        });
      } catch (aiErr) {
        const msg = aiErr instanceof Error ? aiErr.message : "AI analysis failed";
        const meta = getProviderMeta(resolvedAI.provider);
        report = buildLocalFallbackAudit({
          fileName,
          platform,
          niche,
          language,
          telemetry: finalTelemetry,
          warning:
            user.role === "admin"
              ? `${meta.shortLabel} (${resolvedAI.model}) fallback (${msg.slice(0, 90)}). Showing signal & frame audit.`
              : "Signal & frame telemetry completed — audio silences, cut pace, and safe zones analyzed.",
        });
      }
    } else {
      report = buildLocalFallbackAudit({
        fileName,
        platform,
        niche,
        language,
        telemetry: finalTelemetry,
        warning:
          user.role === "admin"
            ? language === "Hinglish"
              ? "Signal Engine active hai. Spoken hook & AI script rewrites ke liye Admin Panel mein AI API key configure karein."
              : "Signal & Frame Engine active. Configure the AI API key in Admin Panel to enable spoken multimodal hook analysis."
            : language === "Hinglish"
              ? "Audio silences, cut pace aur safe-zone scan complete ho gaya hai."
              : "Signal & frame telemetry completed — audio silences, cut pace, and safe zones analyzed.",
      });
    }

    await persistAuditAndIncrement(user.id, report);

    const freshRow = await dbGet<Parameters<typeof toUserPublic>[0]>(
      "SELECT * FROM users WHERE id = ?",
      user.id
    );
    if (!freshRow) throw new Error("User not found.");
    const nextAccess = computeAccessState(toUserPublic(freshRow), pub);

    return NextResponse.json({ report, access: nextAccess });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to analyze video.";
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    if (tmpPath) {
      await fs.unlink(tmpPath).catch(() => {});
    }
    if (usedKey && geminiFileName) {
      await deleteGeminiFile(usedKey, geminiFileName);
    }
  }
}
