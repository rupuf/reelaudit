"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, ExternalLink, KeyRound, ShieldCheck, Trash2, X } from "lucide-react";

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  onSaveKey: (key: string) => void;
}

export default function ApiKeyModal({ open, onClose, apiKey, onSaveKey }: ApiKeyModalProps) {
  const [draft, setDraft] = useState(apiKey);

  useEffect(() => {
    setDraft(apiKey);
  }, [apiKey, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#111116] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Gemini 2.5 Flash API Settings</h2>
              <p className="text-xs text-zinc-400">Unlock full spoken hook critique, script rewrites &amp; multimodal audit</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Google AI Studio API Key
            </label>
            <input
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#09090B]/80 p-3.5 text-xs text-zinc-400 space-y-2">
            <div className="flex items-center gap-2 font-medium text-emerald-400">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Stored only in your local browser (never saved on any external server).</span>
            </div>
            <p>
              Without a key, ReelAudit still runs our <strong className="text-zinc-200">Local Signal &amp; Frame Engine</strong> (dead-air detection, cut pacing, lighting, sharpness &amp; safe zones). Adding a free Gemini key unlocks spoken Hinglish/English hook analysis.
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-violet-400 hover:text-violet-300"
            >
              Get a free Gemini API key at Google AI Studio <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          {apiKey ? (
            <button
              type="button"
              onClick={() => {
                onSaveKey("");
                setDraft("");
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Key
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveKey(draft.trim());
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save Key
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
