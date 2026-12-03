"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Sparkles } from "lucide-react";
import HeroVortexCanvas from "@/components/canvas/HeroVortexCanvas";
import { LANDING_READY_EVENT } from "@/components/chrome/LandingLoader";
import { HERO_CONTENT } from "@/data/content";

gsap.registerPlugin(ScrollTrigger);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Renders `" × "`-delimited hero keywords with luminous emerald separators. */
function DisciplineTokens({ text }: { text: string }) {
  const parts = text.split(" × ");
  return (
    <>
      {parts.map((item, idx) => (
        <span key={item} className="inline-flex items-center gap-1.5">
          <span>{item}</span>
          {idx < parts.length - 1 && (
            <span className="text-[#C6F29D] drop-shadow-[0_0_6px_rgba(198,242,157,0.55)]">
              ×
            </span>
          )}
        </span>
      ))}
    </>
  );
}

export default function HeroSection() {
  const wrapperRef = useRef<HTMLElement | null>(null);
  const heroLayerRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const line1Ref = useRef<HTMLSpanElement | null>(null);
  const line2Ref = useRef<HTMLSpanElement | null>(null);
  const line3Ref = useRef<HTMLSpanElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const ctasRef = useRef<HTMLDivElement | null>(null);
  const bottomRowRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(0);

  useIsomorphicLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const heroEl = heroLayerRef.current;
    if (!wrapper || !heroEl) return;

    const lines = [line1Ref.current, line2Ref.current, line3Ref.current].filter(Boolean);
    const ctaItems = ctasRef.current ? Array.from(ctasRef.current.children) : [];
    const blockTargets = [
      eyebrowRef.current,
      subtitleRef.current,
      bottomRowRef.current,
    ].filter(Boolean);
    const allTargets = [...lines, ...ctaItems, ...blockTargets];

    let revealed = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let onLandingReady: (() => void) | null = null;

    const ctx = gsap.context(() => {
      // Scroll scrub dissolve (operates strictly on outer heroEl)
      const st = ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          // 0.00 -> 0.36: Hero copy softly scales & dissolves into the vortex before Sustainability arrives
          const heroOpacity = Math.max(0, 1 - Math.max(0, (p - 0.03) / 0.30));
          const heroScale = 1 + Math.min(p / 0.36, 1) * 0.05;
          const heroBlur = Math.min(Math.max(0, (p - 0.05) / 0.28) * 7, 7);
          heroEl.style.opacity = String(heroOpacity);
          heroEl.style.transform = `scale(${heroScale.toFixed(4)})`;
          heroEl.style.filter = `blur(${heroBlur.toFixed(1)}px)`;
          heroEl.style.pointerEvents = heroOpacity > 0.25 ? "auto" : "none";
        },
      });

      const prefersReduced =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

      if (prefersReduced) {
        gsap.set(allTargets, { clearProps: "transform,opacity" });
        return () => st.kill();
      }

      // Prepare initial masked reveal positions synchronously before paint
      gsap.set(lines, { yPercent: 115, opacity: 0 });
      gsap.set([eyebrowRef.current, subtitleRef.current, bottomRowRef.current].filter(Boolean), {
        y: 18,
        opacity: 0,
      });
      if (ctaItems.length > 0) {
        gsap.set(ctaItems, { y: 18, opacity: 0 });
      }

      const playEntrance = (delaySec: number) => {
        if (revealed) return;
        revealed = true;
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        if (onLandingReady) {
          window.removeEventListener(LANDING_READY_EVENT, onLandingReady);
        }

        // Strict sequential wave: Eyebrow -> Headline Lines -> Subtitle -> Buttons -> Bottom Bar
        const tl = gsap.timeline({ delay: delaySec });
        if (eyebrowRef.current) {
          tl.to(eyebrowRef.current, {
            y: 0,
            opacity: 1,
            duration: 0.56,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        }
        if (lines.length > 0) {
          tl.to(
            lines,
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.09,
              ease: "power4.out",
              clearProps: "transform,opacity",
            },
            eyebrowRef.current ? "-=0.28" : 0
          );
        }
        if (subtitleRef.current) {
          tl.to(
            subtitleRef.current,
            {
              y: 0,
              opacity: 1,
              duration: 0.58,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
            "-=0.32"
          );
        }
        if (ctaItems.length > 0) {
          tl.to(
            ctaItems,
            {
              y: 0,
              opacity: 1,
              duration: 0.54,
              stagger: 0.09,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
            "-=0.26"
          );
        }
        if (bottomRowRef.current) {
          tl.to(
            bottomRowRef.current,
            {
              y: 0,
              opacity: 1,
              duration: 0.50,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
            "-=0.18"
          );
        }
      };

      const win = window as unknown as { __arkafHomeLoaded?: boolean };
      if (win.__arkafHomeLoaded) {
        playEntrance(0.06);
      } else {
        onLandingReady = () => playEntrance(0.24);
        window.addEventListener(LANDING_READY_EVENT, onLandingReady, { once: true });
        fallbackTimer = setTimeout(() => playEntrance(0.05), 3200);
      }

      return () => {
        st.kill();
      };
    }, wrapper);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (onLandingReady) {
        window.removeEventListener(LANDING_READY_EVENT, onLandingReady);
      }
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="hero"
      ref={wrapperRef}
      className="relative z-10 h-[155vh] bg-[#041d1a]"
    >
      <div className="sticky top-0 h-screen h-[100dvh] w-full overflow-hidden flex items-center bg-[#041d1a]">
        {/* Realtime 3D Botanical Particle Vortex Tunnel */}
        <HeroVortexCanvas progressRef={progressRef} />

        {/* Subtle footer-green readability vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 70% at 24% 52%, rgba(4,29,26,0.62) 0%, rgba(4,29,26,0.16) 60%, rgba(3,18,14,0.52) 100%)",
          }}
        />

        {/* Hero Foreground Stage */}
        <div
          ref={heroLayerRef}
          className="relative z-10 w-full max-w-[1160px] mx-auto px-5 sm:px-14 pt-20 pb-6 sm:pb-8 flex flex-col justify-between h-full will-change-transform"
        >
          <div className="my-auto">
            {/* Eyebrow pill with crisp #C6F29D spotlight border & contrast */}
            <div
              ref={eyebrowRef}
              className="inline-flex items-center gap-3 rounded-full border border-[#C6F29D]/55 bg-[#04241e]/88 backdrop-blur-md px-4 sm:px-6 py-2.5 sm:py-3 mb-5 sm:mb-7 shadow-[0_0_24px_rgba(198,242,157,0.20),inset_0_1px_1px_rgba(255,255,255,0.2)] max-w-full"
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#C6F29D] shrink-0 drop-shadow-[0_0_8px_rgba(198,242,157,0.75)]" />
              <span className="font-mono-label text-[11px] sm:text-[15px] md:text-[18px] lg:text-[20px] font-semibold tracking-[0.12em] sm:tracking-[0.14em] text-[#edf8e3] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <DisciplineTokens text={HERO_CONTENT.eyebrow} />
              </span>
            </div>

            {/* EXACT 3-Line Masked Display Headline calibrated cleanly across narrow phones and ultrawide screens */}
            <h1 className="text-[clamp(1.38rem,5.1vw,3.35rem)] sm:text-[clamp(1.85rem,3.6vw,3.45rem)] font-medium tracking-[-0.038em] leading-[1.04] uppercase">
              <span className="block overflow-hidden py-[0.04em] -my-[0.04em]">
                <span ref={line1Ref} className="block text-white whitespace-nowrap will-change-transform">
                  {HERO_CONTENT.line1}
                </span>
              </span>
              <span className="block overflow-hidden py-[0.04em] -my-[0.04em]">
                <span ref={line2Ref} className="block text-white whitespace-nowrap will-change-transform">
                  {HERO_CONTENT.line2}
                </span>
              </span>
              <span className="block overflow-hidden py-[0.06em] -my-[0.06em]">
                <span
                  ref={line3Ref}
                  className="block text-[#C6F29D] neon-text-glow whitespace-nowrap will-change-transform"
                >
                  {HERO_CONTENT.line3Accent}
                </span>
              </span>
            </h1>

            {/* Generous Editorial Subtitle */}
            <p
              ref={subtitleRef}
              className="mt-4 sm:mt-6 max-w-[680px] text-[clamp(0.92rem,1.55vw,1.25rem)] text-[#d5eebc] font-light leading-[1.54]"
            >
              {HERO_CONTENT.subtitle}
            </p>

            {/* The 3 Hero CTAs wrapped cleanly with zero CSS transition fighting GSAP */}
            <div ref={ctasRef} className="mt-7 sm:mt-9 flex flex-wrap items-center gap-3 sm:gap-3.5">
              {/* 1. What We Do */}
              <div>
                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C6F29D] hover:bg-[#d5f8b3] text-[#03120b] border border-[#d9f9b8]/50 font-mono-label text-[10px] sm:text-[11.5px] font-semibold px-5 sm:px-6 py-3.5 sm:py-4 neon-box-glow hover:scale-[1.03] active:scale-[0.99] transition-all"
                >
                  {HERO_CONTENT.primaryCta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* 2. Discover ARKAF Edge */}
              <div>
                <div className="liquid-glass-btn-wrap">
                  <Link
                    href="/discover"
                    className="liquid-glass-btn text-[#C6F29D] hover:text-white font-mono-label text-[10px] sm:text-[11.5px] font-semibold px-5 sm:px-6 py-3.5 sm:py-4"
                  >
                    <span className="liquid-glass-btn-shine" />
                    <span className="relative z-10 flex items-center gap-2">
                      {HERO_CONTENT.discoverCta}
                      <ArrowRight className="w-3.5 h-3.5 text-[#C6F29D]" />
                    </span>
                  </Link>
                </div>
              </div>

              {/* 3. Explore Our Work */}
              <div>
                <div className="liquid-glass-btn-wrap">
                  <Link
                    href="/work"
                    className="liquid-glass-btn text-[#C6F29D] hover:text-white font-mono-label text-[10px] sm:text-[11.5px] font-semibold px-5 sm:px-6 py-3.5 sm:py-4"
                  >
                    <span className="liquid-glass-btn-shine" />
                    <span className="relative z-10">{HERO_CONTENT.secondaryCta}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Utility Row with Transparent Crest & Prominent Right Discipline Badge */}
          <div ref={bottomRowRef} className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-2 font-mono-label text-[9.5px] sm:text-[10.5px] font-medium text-[#d5eebc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/arkaf-mark-mint.png"
                alt=""
                aria-hidden="true"
                className="w-4 h-4 object-contain"
              />
              <span>ARKAF EDGE</span>
            </span>

            <div className="inline-flex items-center gap-2 sm:gap-2.5 rounded-full border border-[#C6F29D]/50 bg-[#04241e]/88 backdrop-blur-md px-3.5 sm:px-5 py-1.5 sm:py-2 shadow-[0_0_22px_rgba(198,242,157,0.18),inset_0_1px_1px_rgba(255,255,255,0.18)]">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#C6F29D] animate-pulse-dot shrink-0 shadow-[0_0_10px_#C6F29D]" />
              <span className="font-mono-label text-[9px] sm:text-[11px] font-semibold tracking-[0.13em] text-[#edf8e3] inline-flex flex-wrap items-center gap-x-1.5">
                <DisciplineTokens text={HERO_CONTENT.bottomRight} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
