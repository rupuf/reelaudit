"use client";

import { useEffect, useState } from "react";
import { Flame, Timer } from "lucide-react";

const CYCLE_SEC = 2 * 3600 + 47 * 60 + 39; // Rolling 02h 47m 39s evergreen offer window

export default function OfferCountdownBanner({ compact = false }: { compact?: boolean }) {
  const [secsLeft, setSecsLeft] = useState(CYCLE_SEC);

  useEffect(() => {
    const computeRemaining = () => {
      const epochSec = Math.floor(Date.now() / 1000);
      const rem = CYCLE_SEC - (epochSec % CYCLE_SEC);
      return rem > 0 ? rem : CYCLE_SEC;
    };
    setSecsLeft(computeRemaining());
    const id = window.setInterval(() => {
      setSecsLeft(computeRemaining());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hrs = String(Math.floor(secsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secsLeft % 60).padStart(2, "0");

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF5A1F]/40 bg-gradient-to-r from-[#FF5A1F]/15 via-[#FF5A1F]/5 to-amber-500/10 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 text-[#FF5A1F]" />
          <span className="rounded bg-[#FF5A1F] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-black">
            90% OFF
          </span>
          <span className="text-[11px] font-semibold text-[#F5F5F2]">
            Creator Launch Deal
          </span>
        </div>
        <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-300">
          <Timer className="h-3.5 w-3.5 text-amber-400" />
          <span>
            {hrs}:{mins}:{secs}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-6 flex max-w-xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#FF5A1F]/40 bg-gradient-to-r from-[#FF5A1F]/15 via-[#0F0F13] to-amber-500/10 px-5 py-3 shadow-[0_0_40px_rgba(255,90,31,0.12)]">
      <div className="flex items-center gap-2">
        <Flame className="h-4 w-4 text-[#FF5A1F]" />
        <span className="rounded-md bg-[#FF5A1F] px-2 py-0.5 font-mono text-[11px] font-extrabold tracking-wide text-black">
          90% OFF
        </span>
        <span className="text-xs font-semibold text-[#F5F5F2]">
          Limited-Time Creator Offer Ends In:
        </span>
      </div>
      <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold text-amber-300">
        <span className="rounded-lg border border-amber-400/30 bg-black/50 px-2 py-1">{hrs}h</span>
        <span>:</span>
        <span className="rounded-lg border border-amber-400/30 bg-black/50 px-2 py-1">{mins}m</span>
        <span>:</span>
        <span className="rounded-lg border border-amber-400/30 bg-black/50 px-2 py-1">{secs}s</span>
      </div>
    </div>
  );
}
