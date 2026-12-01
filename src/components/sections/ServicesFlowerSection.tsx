"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import GlassFlowerCanvas from "@/components/canvas/GlassFlowerCanvas";
import { SERVICES_CONTENT, SERVICES_DISCIPLINES } from "@/data/content";

gsap.registerPlugin(ScrollTrigger);

export default function ServicesFlowerSection() {
  const wrapperRef = useRef<HTMLElement | null>(null);
  const flowerFadeRef = useRef<HTMLDivElement | null>(null);
  const uiTextWrapRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(0);
  const revealRef = useRef<number>(0);
  const animTriggerRef = useRef<ScrollTrigger | null>(null);
  const [scrollActive, setScrollActive] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mobileActive, setMobileActive] = useState(0);

  const activeIdx = hoveredIdx !== null ? hoveredIdx : scrollActive;
  const activeDiscipline = SERVICES_DISCIPLINES[activeIdx] || SERVICES_DISCIPLINES[0];

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const flowerLayer = flowerFadeRef.current;
    const uiLayer = uiTextWrapRef.current;
    if (!wrapper || !flowerLayer || !uiLayer) return;

    const ctx = gsap.context(() => {
      // Strictly sequenced reveal ONCE #services pins:
      // 1) Flower rises & illuminates first, 2) Service texts fade in cleanly afterward
      const introTl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapper,
          start: "top 2px",
          end: "bottom bottom",
          toggleActions: "play none none reverse",
        },
      });

      introTl.fromTo(
        flowerLayer,
        { opacity: 0, y: 90, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.05,
          ease: "power3.out",
        },
        0
      );

      introTl.fromTo(
        revealRef,
        { current: 0.14 },
        {
          current: 1.0,
          duration: 1.25,
          ease: "power2.out",
        },
        0
      );

      introTl.fromTo(
        uiLayer,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power2.out",
        },
        0.55
      );

      // When #services opens directly at top of /services, play the sequenced flower->text intro cleanly
      if (wrapper.getBoundingClientRect().top <= 4) {
        introTl.play(0);
      }

      // Continuous flower bloom + rotation + 01..05 discipline progression as user scrolls through #services
      const st = ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          const idx = Math.min(
            SERVICES_DISCIPLINES.length - 1,
            Math.max(0, Math.floor(p * SERVICES_DISCIPLINES.length))
          );
          setScrollActive(idx);
          setMobileActive(idx);
        },
      });
      animTriggerRef.current = st;

      return () => {
        animTriggerRef.current = null;
        st.kill();
      };
    }, wrapper);

    return () => ctx.revert();
  }, []);

  const scrollToDiscipline = (idx: number) => {
    setMobileActive(idx);
    setScrollActive(idx);
    const wrapper = wrapperRef.current;
    const st = animTriggerRef.current;
    if (!wrapper) return;
    const progressTargets = [0.10, 0.30, 0.50, 0.70, 0.90];
    const targetScroll = st
      ? st.start + progressTargets[idx] * (st.end - st.start)
      : wrapper.offsetTop + progressTargets[idx] * (wrapper.offsetHeight - window.innerHeight);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (target: number, opts?: object) => void } }).__lenis;
    if (lenis) {
      lenis.scrollTo(targetScroll, { duration: 1.0 });
    } else {
      window.scrollTo({ top: targetScroll, behavior: "smooth" });
    }
  };

  return (
    <section
      id="services"
      ref={wrapperRef}
      className="relative z-30 h-[290vh] md:h-[340vh] bg-transparent"
    >
      <div className="sticky top-0 h-screen h-[100dvh] w-full overflow-hidden bg-transparent flex flex-col justify-between">
        {/* Flower fades in gently as section enters focus, screen-blended cleanly onto deep forest backdrop */}
        <div
          ref={flowerFadeRef}
          style={{ opacity: 0 }}
          className="absolute inset-0 will-change-[opacity,transform] pointer-events-none mix-blend-screen"
        >
          <GlassFlowerCanvas progressRef={progressRef} revealRef={revealRef} />
        </div>

        {/* Subtle botanical pine edge fade */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 52%, transparent 22%, rgba(3,25,22,0.24) 58%, rgba(3,25,22,0.62) 100%)",
          }}
        />

        {/* Textured UI Layer — fades in smoothly AFTER flower entrance */}
        <div
          ref={uiTextWrapRef}
          style={{ opacity: 0 }}
          className="relative z-20 w-full h-full flex flex-col justify-between pointer-events-none will-change-[opacity,transform]"
        >
        {/* Top-Center Section Intro with subtle readability scrim behind header */}
        <div className="relative z-10 w-full max-w-2xl mx-auto px-4 pt-18 sm:pt-20 md:pt-22 pb-4 text-center pointer-events-none">
          <div
            className="pointer-events-none absolute -inset-x-10 -top-4 bottom-0 -z-10"
            style={{
              background:
                "radial-gradient(ellipse 75% 85% at 50% 40%, rgba(3,25,22,0.68) 0%, rgba(4,31,24,0.34) 60%, transparent 100%)",
            }}
          />
          <div className="inline-flex items-center gap-2 font-mono-label text-[8.5px] sm:text-[10px] text-[#14f884] mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#14f884] animate-pulse" />
            <span>{SERVICES_CONTENT.eyebrow}</span>
          </div>
          <h2 className="text-[clamp(1.3rem,2.5vw,2.2rem)] font-medium tracking-[-0.035em] uppercase leading-tight text-white">
            One partner.{" "}
            <span className="text-[#14f884] neon-text-glow">Many edges.</span>
          </h2>
          <p className="mt-1 text-[10.5px] sm:text-xs text-[#b8c7c2] font-light leading-snug max-w-xl mx-auto">
            {SERVICES_CONTENT.subtitle}
          </p>
        </div>

        {/* MOBILE VIEW (<768px): 5-Tab Liquid Glass Strip + Clean Bottom Editorial Sheet */}
        <div className="relative z-20 w-full px-3 sm:px-4 pb-4 md:hidden mt-auto pointer-events-auto">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 no-scrollbar">
            {SERVICES_DISCIPLINES.map((item, idx) => {
              const active = mobileActive === idx;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => scrollToDiscipline(idx)}
                  className={`shrink-0 px-3 py-1.5 rounded-full font-mono-label text-[9px] font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#6bbf94] text-[#03120b] border border-[#8cd8b1]/40 shadow-[0_4px_12px_rgba(70,148,108,0.22)]"
                      : "liquid-glass-pill text-white/75"
                  }`}
                >
                  {item.num} {item.label}
                </button>
              );
            })}
          </div>

          <div
            data-lenis-prevent
            className="rounded-2xl liquid-glass p-4 max-h-[43dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-mono-label text-[9px] text-[#14f884] font-semibold">
                {activeDiscipline.num} // 05 — {activeDiscipline.label}
              </span>
            </div>
            <p className="text-xs font-semibold text-white mb-1">
              {activeDiscipline.tagline}
            </p>
            <div className="space-y-1.5 text-[11.5px] text-[#c7d6d1] font-light leading-relaxed">
              {activeDiscipline.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/10">
              <span className="block font-mono-label text-[8px] text-white/45 uppercase mb-1.5">
                Capabilities
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeDiscipline.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="px-2.5 py-0.5 rounded-full border border-white/15 bg-white/5 font-mono-label text-[8.5px] text-[#d4ede4]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP VIEW (md+): Frameless High-Fashion Editorial Layout around Open Flower */}
        <div className="hidden md:flex relative z-20 w-full max-w-[1400px] mx-auto px-8 lg:px-14 flex-1 items-center justify-between gap-6 pointer-events-none">
          {/* LEFT: Weightless Optical Vertical Chapter Index (NO clunky rectangular dashboard boxes!) */}
          <div
            onMouseLeave={() => setHoveredIdx(null)}
            className="relative pl-6 py-2 flex flex-col gap-5 pointer-events-auto"
          >
            {/* Vertical subtle optical rail + animated laser indicator */}
            <div className="absolute left-0 top-2 bottom-2 w-[1.5px] bg-white/12 rounded-full">
              <div
                className="w-[3px] -ml-[0.75px] h-8 rounded-full bg-[#14f884] shadow-[0_0_16px_#14f884] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateY(${activeIdx * 52}px)` }}
              />
            </div>

            {SERVICES_DISCIPLINES.map((item, idx) => {
              const isSelected = activeIdx === idx;
              return (
                <button
                  key={item.num}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => scrollToDiscipline(idx)}
                  className="group text-left h-[32px] flex items-center gap-3.5 cursor-pointer focus:outline-none transition-all duration-300"
                >
                  <span
                    className={`font-mono-label text-[10px] font-semibold transition-colors duration-300 ${
                      isSelected
                        ? "text-[#14f884]"
                        : "text-white/30 group-hover:text-[#14f884]/75"
                    }`}
                  >
                    {item.num}
                  </span>
                  <span
                    className={`font-medium uppercase tracking-[-0.03em] transition-all duration-300 origin-left ${
                      isSelected
                        ? "text-white text-[clamp(1.05rem,1.45vw,1.35rem)] translate-x-1.5 drop-shadow-[0_0_18px_rgba(20,248,132,0.28)]"
                        : "text-white/35 text-xs lg:text-sm group-hover:text-white/80 group-hover:translate-x-1"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Frameless Floating Editorial Manifesto + Liquid Glass Capability Constellation */}
          <div className="w-[330px] lg:w-[410px] xl:w-[440px] pointer-events-auto">
            <div
              key={activeDiscipline.num}
              data-lenis-prevent
              className="animate-fade-slide-up relative pl-5 lg:pl-6 py-3 pr-3 border-l border-[#14f884]/45 bg-gradient-to-r from-black/78 via-black/62 to-black/25 backdrop-blur-[4px] rounded-r-2xl max-h-[62dvh] overflow-y-auto"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono-label text-[9.5px] font-semibold text-[#14f884] tracking-[0.16em]">
                  [ {activeDiscipline.num} // {activeDiscipline.label} ]
                </span>
              </div>

              <h3 className="text-[clamp(1.35rem,2.1vw,2rem)] font-medium text-white leading-[1.12] tracking-[-0.035em]">
                {activeDiscipline.tagline}
              </h3>

              <div className="mt-3 space-y-2 text-xs lg:text-[13.5px] text-[#c7d6d1] font-light leading-[1.58]">
                {activeDiscipline.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10">
                <span className="block font-mono-label text-[8.5px] text-white/45 uppercase tracking-widest mb-2">
                  Capabilities
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeDiscipline.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="px-2.5 py-1 rounded-full liquid-glass-pill font-mono-label text-[8.5px] lg:text-[9px] text-[#d4ede4]"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Optical Sequence Dots (Desktop — no guide text) */}
        <div className="hidden md:flex relative z-20 w-full max-w-[1400px] mx-auto px-8 lg:px-14 pb-5 items-center justify-center pointer-events-auto">
          <div className="flex items-center gap-2">
            {SERVICES_DISCIPLINES.map((d, i) => (
              <button
                key={d.num}
                type="button"
                onClick={() => scrollToDiscipline(i)}
                aria-label={`Select ${d.label}`}
                className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                  activeIdx === i ? "w-8 bg-[#46946c]" : "w-3 bg-white/20 hover:bg-white/45"
                }`}
              />
            ))}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
