"use client";

import { cn } from "@/lib/cn";

interface BrandMarkProps {
  className?: string;
  size?: "sm" | "md";
}

/**
 * Custom camera-viewfinder mark with a Cinema Tally dot (#FF5A1F).
 * Replaces generic AI sparkle icons with an authentic post-production emblem.
 */
export default function BrandMark({ className, size = "md" }: BrandMarkProps) {
  const dims = size === "sm" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-[10px]";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center border border-white/15 bg-[#111115] shadow-inner shadow-white/[0.04]",
        dims,
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5 text-[#F5F5F2]"
        aria-hidden="true"
      >
        {/* Top-left bracket */}
        <path
          d="M4.5 9V6.2C4.5 5.26112 5.26112 4.5 6.2 4.5H9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Top-right bracket */}
        <path
          d="M15 4.5H17.8C18.7389 4.5 19.5 5.26112 19.5 6.2V9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Bottom-left bracket */}
        <path
          d="M4.5 15V17.8C4.5 18.7389 5.26112 19.5 6.2 19.5H9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Bottom-right bracket */}
        <path
          d="M15 19.5H17.8C18.7389 19.5 19.5 18.7389 19.5 17.8V15"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Inner precision frame ring */}
        <rect
          x="8.25"
          y="8.25"
          width="7.5"
          height="7.5"
          rx="1.5"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
        />
        {/* Cinema REC Tally Center */}
        <circle cx="12" cy="12" r="2.2" fill="#FF5A1F" />
      </svg>
    </div>
  );
}
