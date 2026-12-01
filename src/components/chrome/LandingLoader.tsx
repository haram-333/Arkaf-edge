"use client";

import { useEffect, useRef, useState } from "react";

export const LANDING_READY_EVENT = "arkaf:landing-ready";

interface ArkafWindow extends Window {
  __arkafHomeLoaded?: boolean;
  __lenis?: { stop: () => void; start: () => void };
}

/**
 * Editorial curtain preloader displayed exclusively while `/` (the landing page)
 * finishes hydrating and loading initial hero assets/fonts.
 */
export default function LandingLoader() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return !Boolean((window as ArkafWindow).__arkafHomeLoaded);
  });
  const [closing, setClosing] = useState(false);

  const countRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const win = window as ArkafWindow;
    if (win.__arkafHomeLoaded) {
      setVisible(false);
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    win.__lenis?.stop();

    const lockScroll = (e: WheelEvent | TouchEvent) => {
      e.preventDefault();
    };
    document.addEventListener("wheel", lockScroll, { passive: false });
    document.addEventListener("touchmove", lockScroll, { passive: false });

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const minDuration = prefersReduced ? 120 : 1050;
    const maxCapMs = prefersReduced ? 300 : 2500;
    const startTime = performance.now();

    let docComplete = document.readyState === "complete";
    let fontsComplete = false;
    let finished = false;
    let rafId = 0;
    let displayPct = 0;

    const onWindowLoad = () => {
      docComplete = true;
    };
    if (!docComplete) {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fontsComplete = true;
      }).catch(() => {
        fontsComplete = true;
      });
    } else {
      fontsComplete = true;
    }

    const closeTimers: ReturnType<typeof setTimeout>[] = [];

    const unlockScroll = () => {
      document.removeEventListener("wheel", lockScroll);
      document.removeEventListener("touchmove", lockScroll);
      html.style.overflow = "";
      body.style.overflow = "";
      win.__lenis?.start();
    };

    const finishLoading = () => {
      if (finished) return;
      finished = true;

      if (countRef.current) countRef.current.textContent = "100";
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      if (phaseRef.current) phaseRef.current.textContent = "READY";

      closeTimers.push(
        setTimeout(() => {
          win.__arkafHomeLoaded = true;
          window.dispatchEvent(new CustomEvent(LANDING_READY_EVENT));
          setClosing(true);

          // Unlock page scrolling cleanly as curtain lifts
          unlockScroll();

          closeTimers.push(
            setTimeout(() => {
              setVisible(false);
            }, 760)
          );
        }, prefersReduced ? 40 : 160)
      );
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const assetsReady = (docComplete && fontsComplete && elapsed >= minDuration) || elapsed >= maxCapMs;

      const target = assetsReady ? 100 : Math.min(88, (elapsed / minDuration) * 82);
      displayPct += (target - displayPct) * (assetsReady ? 0.24 : 0.11);

      const shown = Math.min(100, Math.round(displayPct));
      if (countRef.current) {
        countRef.current.textContent = String(shown).padStart(2, "0");
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${Math.min(1, displayPct / 100)})`;
      }
      if (phaseRef.current && !assetsReady) {
        phaseRef.current.textContent =
          shown < 45 ? "INITIALIZING EXPERIENCE" : "PREPARING DIGITAL FIELD";
      }

      if (assetsReady && displayPct >= 99.3) {
        finishLoading();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      closeTimers.forEach(clearTimeout);
      window.removeEventListener("load", onWindowLoad);
      unlockScroll();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-label="Loading ARKAF Edge"
      role="status"
      className={`fixed inset-0 z-[120] bg-[#041d1a] text-white flex flex-col justify-between px-6 sm:px-14 py-8 sm:py-11 select-none overflow-hidden transition-all duration-[750ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        closing
          ? "-translate-y-full pointer-events-none"
          : "translate-y-0 pointer-events-auto"
      }`}
    >
      {/* Subtle botanical ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 64% 56% at 50% 48%, rgba(198,242,157,0.10) 0%, rgba(4,29,26,0.35) 56%, rgba(3,14,10,0.92) 100%)",
        }}
      />

      {/* Top Strip */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/arkaf-mark-white.png"
            alt="ARKAF Edge logo"
            className="w-6 h-6 object-contain"
          />
          <span className="font-semibold tracking-[-0.03em] text-sm sm:text-base">
            <span className="text-white">ARKAF</span>
            <span className="text-[#C6F29D]">EDGE.</span>
          </span>
        </div>

        <span className="font-mono-label text-[9.5px] sm:text-[10.5px] text-[#C6F29D]/75 tracking-[0.16em]">
          REGENERATIVE GROWTH STUDIO
        </span>
      </div>

      {/* Centered Emblem + Counter + Hairline Track */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto px-4">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 mb-6 flex items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full animate-[spin_9s_linear_infinite]"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#C6F29D"
              strokeWidth="0.9"
              strokeOpacity="0.28"
              strokeDasharray="6 6"
            />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/arkaf-seal-light.png"
            alt="ARKAF Edge seal"
            className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
          />
        </div>

        <div className="flex items-baseline gap-1 font-mono text-[#C6F29D] leading-none">
          <span
            ref={countRef}
            className="text-[clamp(2.8rem,8.5vw,5.6rem)] font-medium tracking-[-0.05em] tabular-nums"
          >
            00
          </span>
          <span className="text-base sm:text-2xl text-[#C6F29D]/70 font-medium">
            %
          </span>
        </div>

        {/* Centered Hairline Progress Bar */}
        <div className="mt-5 w-48 sm:w-64 h-[2px] rounded-full bg-white/10 overflow-hidden">
          <div
            ref={barRef}
            className="w-full h-full origin-left bg-[#C6F29D] will-change-transform"
            style={{
              transform: "scaleX(0)",
              boxShadow: "0 0 12px rgba(198, 242, 157, 0.75)",
            }}
          />
        </div>

        <span
          ref={phaseRef}
          className="mt-3.5 font-mono-label text-[9.5px] sm:text-[10px] text-[#d5eebc]/75 tracking-[0.18em]"
        >
          INITIALIZING EXPERIENCE
        </span>
      </div>

      {/* Bottom Editorial Tagline */}
      <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/10">
        <span className="font-mono-label text-[9.5px] sm:text-[10.5px] text-[#d5eebc]/70">
          GROWTH SHOULD LEAVE SOMETHING GOOD BEHIND.
        </span>
        <span className="hidden sm:inline-block font-mono-label text-[10px] text-[#C6F29D]/75">
          LOADING
        </span>
      </div>
    </div>
  );
}
