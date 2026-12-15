import { AdminSettings } from "@/types/audit";

export type AIProviderId =
  | "nvidia"
  | "gemini"
  | "openai"
  | "groq"
  | "openrouter"
  | "anthropic";

export interface AIModelOption {
  id: string;
  label: string;
  supportsVision: boolean;
}

export interface AIProviderMeta {
  id: AIProviderId;
  label: string;
  shortLabel: string;
  keyField: keyof Pick<
    AdminSettings,
    | "nvidia_api_key"
    | "gemini_api_key"
    | "openai_api_key"
    | "groq_api_key"
    | "openrouter_api_key"
    | "anthropic_api_key"
  >;
  keyPlaceholder: string;
  keyHint: string;
  defaultModel: string;
  models: AIModelOption[];
}

export const AI_PROVIDERS: AIProviderMeta[] = [
  {
    id: "nvidia",
    label: "NVIDIA NIM (Free)",
    shortLabel: "NVIDIA NIM",
    keyField: "nvidia_api_key",
    keyPlaceholder: "nvapi-xxxxxxxx...",
    keyHint: "NVIDIA NIM API Key (`nvapi-...`)",
    defaultModel: "auto",
    models: [
      { id: "auto", label: "Auto (Nemotron VL → Lightning → Qwen4)", supportsVision: true },
      { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", label: "Nemotron 3.5 Super VL 120B (Vision)", supportsVision: true },
      { id: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "Nemotron 3.5 Lightning 30B (Fast)", supportsVision: false },
      { id: "qwen/qwen4-35b-a3b", label: "Qwen 4 35B", supportsVision: false },
    ],
  },
  {
    id: "gemini",
    label: "Google Gemini",
    shortLabel: "Gemini",
    keyField: "gemini_api_key",
    keyPlaceholder: "AIzaSy...",
    keyHint: "Google Gemini API Key (`AIzaSy...`)",
    defaultModel: "gemini-2.5-flash",
    models: [
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Fast Video + Vision)", supportsVision: true },
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (Deep Analysis)", supportsVision: true },
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash", supportsVision: true },
    ],
  },
  {
    id: "openai",
    label: "OpenAI (GPT)",
    shortLabel: "OpenAI",
    keyField: "openai_api_key",
    keyPlaceholder: "sk-proj-...",
    keyHint: "OpenAI API Key (`sk-...`)",
    defaultModel: "gpt-4o-mini",
    models: [
      { id: "gpt-4o-mini", label: "GPT-4o Mini (Fast Vision)", supportsVision: true },
      { id: "gpt-4o", label: "GPT-4o (Flagship Vision)", supportsVision: true },
      { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", supportsVision: true },
    ],
  },
  {
    id: "groq",
    label: "Groq (Ultra Fast)",
    shortLabel: "Groq",
    keyField: "groq_api_key",
    keyPlaceholder: "gsk_...",
    keyHint: "Groq API Key (`gsk_...`)",
    defaultModel: "meta-llama/llama-4-scout-17b-16e-instruct",
    models: [
      { id: "meta-llama/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B (Vision)", supportsVision: true },
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B Versatile", supportsVision: false },
    ],
  },
  {
    id: "openrouter",
    label: "OpenRouter (All-in-One)",
    shortLabel: "OpenRouter",
    keyField: "openrouter_api_key",
    keyPlaceholder: "sk-or-v1-...",
    keyHint: "OpenRouter API Key (`sk-or-...`)",
    defaultModel: "google/gemini-2.5-flash",
    models: [
      { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (OpenRouter)", supportsVision: true },
      { id: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet (OpenRouter)", supportsVision: true },
      { id: "openai/gpt-4o-mini", label: "GPT-4o Mini (OpenRouter)", supportsVision: true },
      { id: "meta-llama/llama-4-scout", label: "Llama 4 Scout (OpenRouter)", supportsVision: true },
    ],
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    shortLabel: "Claude",
    keyField: "anthropic_api_key",
    keyPlaceholder: "sk-ant-...",
    keyHint: "Anthropic API Key (`sk-ant-...`)",
    defaultModel: "claude-sonnet-4-20250514",
    models: [
      { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4 (Vision)", supportsVision: true },
      { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku (Fast)", supportsVision: true },
    ],
  },
];

export function isValidAIProvider(val: string): val is AIProviderId {
  return AI_PROVIDERS.some((p) => p.id === val);
}

export function getProviderMeta(id: string): AIProviderMeta {
  return AI_PROVIDERS.find((p) => p.id === id) || AI_PROVIDERS[0];
}

export function getProviderKey(settings: AdminSettings, provider: AIProviderId): string {
  const meta = getProviderMeta(provider);
  const fromSettings = (settings[meta.keyField] || "").trim();
  if (fromSettings) return fromSettings;

  if (provider === "nvidia") return (process.env.NVIDIA_API_KEY || "").trim();
  if (provider === "gemini") return (process.env.GEMINI_API_KEY || "").trim();
  if (provider === "openai") return (process.env.OPENAI_API_KEY || "").trim();
  if (provider === "groq") return (process.env.GROQ_API_KEY || "").trim();
  if (provider === "openrouter") return (process.env.OPENROUTER_API_KEY || "").trim();
  if (provider === "anthropic") return (process.env.ANTHROPIC_API_KEY || "").trim();
  return "";
}

export function resolveActiveAI(
  settings: AdminSettings,
  headerOverrideKey?: string
): { provider: AIProviderId; apiKey: string; model: string } {
  const override = (headerOverrideKey || "").trim();
  if (override) {
    if (override.startsWith("nvapi-")) return { provider: "nvidia", apiKey: override, model: "auto" };
    if (override.startsWith("gsk_")) return { provider: "groq", apiKey: override, model: getProviderMeta("groq").defaultModel };
    if (override.startsWith("sk-or-")) return { provider: "openrouter", apiKey: override, model: getProviderMeta("openrouter").defaultModel };
    if (override.startsWith("sk-ant-")) return { provider: "anthropic", apiKey: override, model: getProviderMeta("anthropic").defaultModel };
    if (override.startsWith("sk-")) return { provider: "openai", apiKey: override, model: getProviderMeta("openai").defaultModel };
    return { provider: "gemini", apiKey: override, model: "gemini-2.5-flash" };
  }

  const preferred = isValidAIProvider(settings.ai_provider) ? settings.ai_provider : "nvidia";
  const prefKey = getProviderKey(settings, preferred);
  if (prefKey) {
    const meta = getProviderMeta(preferred);
    const chosenModel = (settings.ai_model || "").trim();
    const validForProvider = meta.models.some((m) => m.id === chosenModel);
    return {
      provider: preferred,
      apiKey: prefKey,
      model: validForProvider ? chosenModel : meta.defaultModel,
    };
  }

  // Fallback to first provider that has a configured key
  for (const p of AI_PROVIDERS) {
    const k = getProviderKey(settings, p.id);
    if (k) {
      return { provider: p.id, apiKey: k, model: p.defaultModel };
    }
  }

  return {
    provider: preferred,
    apiKey: "",
    model: getProviderMeta(preferred).defaultModel,
  };
}
