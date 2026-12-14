"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "framer-motion";
import { cn } from "@/lib/cn";

/**
 * Cinema-grade spotlight card inspired by Linear & Magic UI.
 * Tracks cursor coordinates to cast a subtle specular reflection across dark studio metal.
 */
interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}

export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(255, 90, 31, 0.11)",
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D0D10] transition-colors duration-300 hover:border-white/[0.16]",
        className
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(520px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 42%)`,
        }}
      />
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(255,255,255,0.045), transparent 50%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Viewport reveal with cinema ease-out deceleration [0.16, 1, 0.3, 1].
 */
interface BlurFadeProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export function BlurFade({
  children,
  className,
  delay = 0,
  yOffset = 18,
}: BlurFadeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: 0.6,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated perimeter light beam framing high-value interactive studio containers.
 */
export function BorderBeam({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] p-px [mask-composite:exclude] [mask:linear-gradient(#fff_0_0)_content-box,linear-gradient(#fff_0_0)]",
        className
      )}
    >
      <div className="absolute left-1/2 top-1/2 h-[200%] w-[200%] -translate-x-1/2 -translate-y-1/2 animate-border-beam bg-[conic-gradient(from_0deg,transparent_0deg,transparent_285deg,rgba(255,90,31,0.75)_325deg,rgba(245,245,242,0.8)_345deg,transparent_360deg)]" />
    </div>
  );
}

/**
 * Smooth spring-style numeric counter triggered once in viewport.
 */
interface NumberTickerProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function NumberTicker({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = useState(value.toFixed(decimals));

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.15,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplay(latest.toFixed(decimals));
      },
    });
    return () => controls.stop();
  }, [inView, value, decimals]);

  return (
    <span ref={ref} className={cn("font-mono tabular-nums", className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

const SPEC_ITEMS = [
  "9:16 REELS SAFE-ZONE HUD",
  "≥0.75s DEAD-AIR SCANNER",
  "-14.0 LUFS BROADCAST LOUDNESS",
  "60 FPS SCENE-CUT TELEMETRY",
  "0–3s SPOKEN HOOK SCORING",
  "HINGLISH & ENGLISH REWRITES",
  "TIMESTAMPED NLE CUT PLAN",
  "PRINT & CLIENT PDF EXPORT",
];

/**
 * Infinite seamless monochrome telemetry ticker bar.
 */
export function SpecMarquee({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden border-y border-white/[0.08] bg-[#09090C] py-3.5",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#060607] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#060607] to-transparent" />
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap font-mono text-[11px] tracking-[0.16em] text-[#8A8A93]">
        {[...SPEC_ITEMS, ...SPEC_ITEMS].map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-8">
            <span className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A1F]" />
              {item}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
