import { NextRequest, NextResponse } from "next/server";
import { computeAccessState, getSessionUser } from "@/lib/auth";
import { getAllSettings, getPublicSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const pub = await getPublicSettings();
  const access = computeAccessState(user, pub);
  if (!access.hasAccess || !access.hasProFeatures) {
    return NextResponse.json(
      {
        error: !access.hasAccess
          ? access.reason || "Active subscription required."
          : `Viral Title, Description & Tags Generator is included in Pro (₹${pub.proPriceInr}/mo). Upgrade to unlock!`,
        code: !access.hasAccess ? "SUBSCRIPTION_REQUIRED" : "PRO_REQUIRED",
      },
      { status: !access.hasAccess ? 402 : 403 }
    );
  }

  try {
    const body = await req.json();
    const platform = String(body.platform || "Instagram Reels");
    const niche = String(body.niche || "Tech & AI");
    const language = String(body.language || "Hinglish") === "English" ? "English" : "Hinglish";
    const angle = String(body.angle || "Curiosity & FOMO");
    const ctaKeyword = String(body.ctaKeyword || "PDF").trim() || "PDF";
    const summary = String(body.summary || "").slice(0, 600);
    const fileName = String(body.fileName || "video.mp4");

    const adminSettings = await getAllSettings();
    const prefNvidia = adminSettings.ai_provider === "nvidia";
    const nvidiaKey = (adminSettings.nvidia_api_key || process.env.NVIDIA_API_KEY || "").trim();
    const geminiKey = (adminSettings.gemini_api_key || process.env.GEMINI_API_KEY || "").trim();
    const activeKey = prefNvidia ? nvidiaKey || geminiKey : geminiKey || nvidiaKey;

    const langRule =
      language === "Hinglish"
        ? "Write in natural, punchy Indian creator Hinglish (Hindi words in Roman script + crisp English tech/marketing terms)."
        : "Write in sharp, high-retention English.";

    const prompt = `You are a viral social media copywriter for ${platform} in the "${niche}" niche.
Video file: ${fileName}
Video audit context: ${summary || `Short-form creator video in ${niche}`}
Requested copy angle: ${angle}
CTA Keyword for comments/DM: ${ctaKeyword}
${langRule}

Return ONLY valid JSON (no markdown fences):
{
  "titles": ["title 1", "title 2", "title 3", "title 4", "title 5"],
  "description": "A complete scroll-stopping post description/caption with hook line, 3 bullet takeaways, comment '${ctaKeyword}' CTA, and 6 niche hashtags.",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8", "tag9", "tag10", "tag11", "tag12"]
}`;

    if (activeKey && activeKey.startsWith("nvapi-")) {
      for (const modelId of ["nvidia/nemotron-3.5-lightning-30b-a3b", "qwen/qwen4-35b-a3b"]) {
        const nvRes = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${activeKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.55,
            max_tokens: 1200,
          }),
        });
        if (nvRes.ok) {
          const nvJson = (await nvRes.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const raw = (nvJson.choices?.[0]?.message?.content || "").trim();
          const s = raw.indexOf("{");
          const e = raw.lastIndexOf("}");
          if (s >= 0 && e > s) {
            const parsed = JSON.parse(raw.slice(s, e + 1));
            return NextResponse.json({
              titles: Array.isArray(parsed.titles) ? parsed.titles : [],
              description: String(parsed.description || ""),
              tags: Array.isArray(parsed.tags) ? parsed.tags : [],
              source: "ai",
            });
          }
          break;
        }
      }
    } else if (activeKey) {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(activeKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.55 },
          }),
        }
      );
      if (gRes.ok) {
        const gJson = (await gRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = (gJson.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
        if (raw) {
          const parsed = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
          return NextResponse.json({
            titles: Array.isArray(parsed.titles) ? parsed.titles : [],
            description: String(parsed.description || ""),
            tags: Array.isArray(parsed.tags) ? parsed.tags : [],
            source: "ai",
          });
        }
      }
    }

    // Smart instant fallback if no AI key configured yet or provider busy
    const isHi = language === "Hinglish";
    const cleanNiche = niche.toLowerCase().replace(/[^a-z0-9]+/g, "");
    return NextResponse.json({
      titles: isHi
        ? [
            `Yeh ${niche} Mistake 90% Creators Karte Hain (${angle})`,
            `Stop Scrolling: ${niche} Ka Sabse Fast Shortcut (2026)`,
            `3 Steps Jo Aapki ${platform} Reach 3x Badha Sakte Hain`,
            `Kisi Ne Nahi Bataya: ${niche} Secret Framework`,
            `Save Kar Lo: ${niche} Complete Guide (${ctaKeyword} Comment)`,
          ]
        : [
            `90% of Creators Miss This ${niche} Fix (${angle})`,
            `Stop Guessing: The ${niche} Workflow That Actually Converts`,
            `3 Changes That Instantly Lift ${platform} Retention`,
            `Why Your ${niche} Videos Drop Viewers at 0:03`,
            `Save This ${niche} Playbook Before Your Next Upload`,
          ],
      description: isHi
        ? `Agar aap ${niche} me fast grow karna chahte ho, toh yeh 30-second breakdown miss mat karna.\n\nIs video me cover kiya:\n• Sabse badi galti jo views rokti hai\n• Exact step-by-step fix jo aap aaj apply kar sakte ho\n• Pro checklist jisse retention aur saves dono badhte hain\n\n👇 Niche "${ctaKeyword}" comment karo, poora link & guide DM me bhej dunga!\n\n#${cleanNiche} #reelsgrowth #contentcreator #viralreels #creatorworkflow #2026`
        : `If you're creating in ${niche}, apply these exact fixes before publishing your next ${platform} upload.\n\nWhat's inside:\n• The #1 retention leak killing early watch time\n• Fast pacing & hook fixes you can apply in 2 minutes\n• The complete checklist for higher saves & shares\n\n👇 Comment "${ctaKeyword}" below and I'll send the full guide straight to your DM.\n\n#${cleanNiche} #contentstrategy #videoretention #creatortips #growth`,
      tags: [
        niche,
        `${niche} tips`,
        `${platform} growth`,
        "viral hook",
        "video retention",
        "content creator",
        "reels editing",
        "youtube shorts",
        "creator workflow",
        "algorithm growth",
        "2026 strategy",
        ctaKeyword.toLowerCase(),
      ],
      source: "template",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate viral packaging." },
      { status: 500 }
    );
  }
}
