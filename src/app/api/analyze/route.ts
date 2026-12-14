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
import { getDb } from "@/lib/db";
import { generateId } from "@/lib/crypto";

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
  fileUri: string;
  mimeType: string;
  fileName: string;
  platform: PlatformType;
  niche: string;
  language: LanguageMode;
  telemetry: LocalTelemetry;
}): Promise<AuditReport> {
  const { apiKey, fileUri, mimeType, fileName, platform, niche, language, telemetry } = opts;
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
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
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

function persistAuditAndIncrement(userId: string, report: AuditReport) {
  const db = getDb();
  const id = report.id.startsWith("aud_") ? report.id : generateId("aud");
  report.id = id;

  // Store slimmed keyframes (4 max) so SQLite stays snappy
  const dbReport: AuditReport = {
    ...report,
    telemetry: {
      ...report.telemetry,
      keyframes: report.telemetry.keyframes.slice(0, 6),
    },
  };

  db.prepare(
    `INSERT INTO audits (id, user_id, file_name, platform, niche, language, engine, viral_score, hook_score, retention_score, av_score, verdict, report_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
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

  db.prepare("UPDATE users SET audits_count = audits_count + 1 WHERE id = ?").run(userId);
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

    const pub = getPublicSettings();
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

    const adminSettings = getAllSettings();
    usedKey = (
      req.headers.get("x-gemini-api-key") ||
      adminSettings.gemini_api_key ||
      process.env.GEMINI_API_KEY ||
      ""
    ).trim();

    const formData = await req.formData();
    const videoFile = formData.get("video");
    if (!videoFile || !(videoFile instanceof File)) {
      return NextResponse.json({ error: "Please upload a valid video file." }, { status: 400 });
    }

    const platform = ((formData.get("platform") as string) || "Instagram Reels") as PlatformType;
    const niche = ((formData.get("niche") as string) || "Tech & AI").trim();
    const language = ((formData.get("language") as string) || "Hinglish") as LanguageMode;

    const ext = path.extname(videoFile.name) || ".mp4";
    tmpPath = path.join(os.tmpdir(), `reelaudit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
    const arrayBuf = await videoFile.arrayBuffer();
    await fs.writeFile(tmpPath, Buffer.from(arrayBuf));

    const telemetry = await runLocalAnalyzer(tmpPath);
    const mimeType = inferMimeType(videoFile.name, videoFile.type);

    let report: AuditReport;
    if (usedKey) {
      try {
        const uploaded = await uploadToGeminiFiles(usedKey, tmpPath, mimeType, videoFile.name);
        geminiFileName = uploaded.name;
        report = await analyzeWithGemini({
          apiKey: usedKey,
          fileUri: uploaded.uri,
          mimeType,
          fileName: videoFile.name,
          platform,
          niche,
          language,
          telemetry,
        });
      } catch (gemErr) {
        const msg = gemErr instanceof Error ? gemErr.message : "Gemini analysis failed";
        report = buildLocalFallbackAudit({
          fileName: videoFile.name,
          platform,
          niche,
          language,
          telemetry,
          warning:
            user.role === "admin"
              ? `AI Engine fallback (${msg.slice(0, 90)}). Showing signal & frame audit.`
              : "Signal & frame telemetry completed — audio silences, cut pace, and safe zones analyzed.",
        });
      }
    } else {
      report = buildLocalFallbackAudit({
        fileName: videoFile.name,
        platform,
        niche,
        language,
        telemetry,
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

    persistAuditAndIncrement(user.id, report);

    const db = getDb();
    const freshRow = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as unknown as Parameters<typeof toUserPublic>[0];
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
