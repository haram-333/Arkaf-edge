"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * YouTube-style top navigation loading bar across App Router page transitions.
 * Driven purely via DOM refs + requestAnimationFrame to stay zero-overhead
 * and immune to React Suspense or concurrent state-update restrictions.
 */
export default function RouteProgressBar() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);

  const activeRef = useRef(false);
  const progressRef = useRef(0);
  const targetPathRef = useRef<string | null>(null);
  const lastPathRef = useRef(pathname);

  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearAllTimers = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };

    const startProgress = (targetPath?: string) => {
      const bar = barRef.current;
      if (!bar) return;

      // Avoid restarting backwards if a click already started progress for this route
      if (
        activeRef.current &&
        targetPath &&
        targetPathRef.current === targetPath
      ) {
        return;
      }

      clearAllTimers();
      activeRef.current = true;
      targetPathRef.current = targetPath ?? null;
      progressRef.current = 0.18;

      bar.style.transition = "none";
      bar.style.opacity = "1";
      bar.style.transform = `scaleX(${progressRef.current})`;
      // Commit initial keyframe so ultra-fast prefetched transitions still sweep smoothly
      void bar.offsetWidth;

      let prevTime = performance.now();

      const tick = (now: number) => {
        if (!activeRef.current || !barRef.current) return;
        const dt = Math.min((now - prevTime) / 1000, 0.1);
        prevTime = now;

        // Asymptotic trickle approaching 90% until destination route mounts
        const step = (0.9 - progressRef.current) * (1 - Math.exp(-1.9 * dt));
        progressRef.current = Math.min(0.9, progressRef.current + Math.max(step, 0.0012));
        barRef.current.style.transform = `scaleX(${progressRef.current})`;

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);

      // Guard against aborted navigations leaving a dangling bar
      safetyTimerRef.current = setTimeout(() => {
        if (!activeRef.current || !barRef.current) return;
        activeRef.current = false;
        targetPathRef.current = null;
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        barRef.current.style.transition = "opacity 220ms ease";
        barRef.current.style.opacity = "0";
        resetTimerRef.current = setTimeout(() => {
          if (barRef.current && !activeRef.current) {
            barRef.current.style.transition = "none";
            barRef.current.style.transform = "scaleX(0)";
          }
        }, 230);
      }, 10000);
    };

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest("a[href]");
      if (!anchor) return;

      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      try {
        const dest = new URL(rawHref, window.location.href);
        if (dest.protocol !== "http:" && dest.protocol !== "https:") return;
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname) return;

        startProgress(dest.pathname);
      } catch {
        // Ignore malformed hrefs
      }
    };

    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = function patchedPushState(
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) {
      if (url) {
        try {
          const dest = new URL(String(url), window.location.href);
          if (
            dest.origin === window.location.origin &&
            dest.pathname !== window.location.pathname
          ) {
            startProgress(dest.pathname);
          }
        } catch {
          // Ignore malformed pushState URLs
        }
      }
      return originalPushState(data, unused, url);
    };

    const handlePopState = () => {
      if (window.location.pathname !== lastPathRef.current) {
        startProgress(window.location.pathname);
      }
    };

    // Listen in capture phase so navigation indicators react on click before handlers mutate DOM
    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
      window.history.pushState = originalPushState;
      clearAllTimers();
    };
  }, []);

  // Snap to 100% and fade out cleanly once the destination pathname renders
  useEffect(() => {
    if (pathname === lastPathRef.current) return;
    lastPathRef.current = pathname;

    const bar = barRef.current;
    if (!activeRef.current || !bar) return;

    activeRef.current = false;
    targetPathRef.current = null;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

    bar.style.transition =
      "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease";
    bar.style.transform = "scaleX(1)";

    finishTimerRef.current = setTimeout(() => {
      if (!barRef.current || activeRef.current) return;
      barRef.current.style.opacity = "0";
      resetTimerRef.current = setTimeout(() => {
        if (barRef.current && !activeRef.current) {
          barRef.current.style.transition = "none";
          barRef.current.style.transform = "scaleX(0)";
        }
      }, 210);
    }, 230);
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[80] h-[3px] pointer-events-none"
    >
      <div
        ref={barRef}
        className="w-full h-full origin-left will-change-transform"
        style={{
          opacity: 0,
          transform: "scaleX(0)",
          background:
            "linear-gradient(90deg, #9ed870 0%, #c6f29d 65%, #e8fad4 100%)",
          boxShadow:
            "0 0 12px rgba(198, 242, 157, 0.85), 0 0 4px rgba(232, 250, 212, 0.92)",
        }}
      />
    </div>
  );
}
