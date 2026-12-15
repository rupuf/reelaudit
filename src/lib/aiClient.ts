import { AIProviderId, getProviderMeta } from "./aiProviders";

export interface KeyframeInput {
  dataUrl: string;
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleanJsonText = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const jsonStart = cleanJsonText.indexOf("{");
  const jsonEnd = cleanJsonText.lastIndexOf("}");
  const slice =
    jsonStart >= 0 && jsonEnd > jsonStart
      ? cleanJsonText.slice(jsonStart, jsonEnd + 1)
      : cleanJsonText;
  return JSON.parse(slice) as Record<string, unknown>;
}

function getOpenAICompatibleEndpoint(provider: AIProviderId): {
  url: string;
  extraHeaders?: Record<string, string>;
} {
  if (provider === "nvidia") {
    return { url: "https://integrate.api.nvidia.com/v1/chat/completions" };
  }
  if (provider === "openai") {
    return { url: "https://api.openai.com/v1/chat/completions" };
  }
  if (provider === "groq") {
    return { url: "https://api.groq.com/openai/v1/chat/completions" };
  }
  if (provider === "openrouter") {
    return {
      url: "https://openrouter.ai/api/v1/chat/completions",
      extraHeaders: {
        "HTTP-Referer": "https://reelaudit-blue.vercel.app",
        "X-Title": "ReelAudit",
      },
    };
  }
  throw new Error(`Unsupported OpenAI-compatible provider: ${provider}`);
}

export async function transcribeAudioWithWhisper(opts: {
  provider: "openai" | "groq";
  apiKey: string;
  audioBlob: Blob;
  fileName: string;
}): Promise<string> {
  const { provider, apiKey, audioBlob, fileName } = opts;
  const endpoint =
    provider === "groq"
      ? "https://api.groq.com/openai/v1/audio/transcriptions"
      : "https://api.openai.com/v1/audio/transcriptions";
  const model = provider === "groq" ? "whisper-large-v3-turbo" : "whisper-1";

  const fd = new FormData();
  fd.append("file", audioBlob, fileName || "audio.wav");
  fd.append("model", model);
  fd.append("response_format", "text");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: fd,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Whisper (${res.status}): ${await res.text()}`);
  }
  return (await res.text()).trim();
}

export async function runProviderJsonPrompt(opts: {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  prompt: string;
  keyframes?: KeyframeInput[];
  temperature?: number;
  maxTokens?: number;
}): Promise<Record<string, unknown>> {
  const {
    provider,
    apiKey,
    model,
    prompt,
    keyframes = [],
    temperature = 0.35,
    maxTokens = 2048,
  } = opts;

  const trimmedFrames = keyframes.filter((k) => k?.dataUrl).slice(0, 6);

  if (provider === "anthropic") {
    const contentBlocks: Array<Record<string, unknown>> = [];
    for (const kf of trimmedFrames) {
      const m = kf.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        contentBlocks.push({
          type: "image",
          source: { type: "base64", media_type: m[1], data: m[2] },
        });
      }
    }
    contentBlocks.push({ type: "text", text: prompt });

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        messages: [{ role: "user", content: contentBlocks }],
      }),
      signal: AbortSignal.timeout(35000),
    });
    if (!res.ok) {
      throw new Error(`Anthropic (${res.status} on ${model}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) throw new Error("Empty response from Anthropic.");
    return extractJsonObject(text);
  }

  if (provider === "gemini") {
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    for (const kf of trimmedFrames) {
      const m = kf.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      }
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature,
          },
        }),
        signal: AbortSignal.timeout(35000),
      }
    );
    if (!res.ok) {
      throw new Error(`Gemini (${res.status} on ${model}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty response from Gemini.");
    return extractJsonObject(text);
  }

  // OpenAI-compatible: nvidia, openai, groq, openrouter
  const { url, extraHeaders } = getOpenAICompatibleEndpoint(provider);
  const meta = getProviderMeta(provider);

  let candidateModels: string[];
  if (provider === "nvidia" && model === "auto") {
    candidateModels =
      trimmedFrames.length > 0
        ? [
            "nvidia/nemotron-3.5-super-vl-120b-a12b",
            "nvidia/nemotron-3.5-lightning-30b-a3b",
            "qwen/qwen4-35b-a3b",
          ]
        : ["nvidia/nemotron-3.5-lightning-30b-a3b", "qwen/qwen4-35b-a3b"];
  } else {
    candidateModels = [model];
  }

  let lastErr = "";
  for (const modelId of candidateModels) {
    const modelMeta = meta.models.find((m) => m.id === modelId);
    const supportsVision = modelMeta ? modelMeta.supportsVision : true;
    const useImages = trimmedFrames.length > 0 && supportsVision;

    const content: unknown = useImages
      ? [
          { type: "text", text: prompt },
          ...trimmedFrames.map((kf) => ({
            type: "image_url",
            image_url: { url: kf.dataUrl },
          })),
        ]
      : prompt;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...(extraHeaders || {}),
        },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content }],
          temperature,
          max_tokens: maxTokens,
        }),
        signal: AbortSignal.timeout(useImages ? 28000 : 22000),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = json.choices?.[0]?.message?.content;
        if (!rawText) throw new Error(`Empty response from ${provider} (${modelId}).`);
        return extractJsonObject(rawText);
      }

      lastErr = `(${res.status} on ${modelId}): ${await res.text()}`;
      if (
        res.status !== 404 &&
        res.status !== 410 &&
        res.status !== 400 &&
        res.status !== 429 &&
        res.status < 500
      ) {
        break;
      }
    } catch (err) {
      lastErr = `(timeout/network on ${modelId}): ${
        err instanceof Error ? err.message : "Request timed out"
      }`;
    }
  }

  throw new Error(`${meta.shortLabel} AI failed ${lastErr}`);
}
