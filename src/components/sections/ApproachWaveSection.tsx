"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ParticleWaveCanvas from "@/components/canvas/ParticleWaveCanvas";
import { APPROACH_STAGES, ARKAF_METHOD_HEADER } from "@/data/content";

gsap.registerPlugin(ScrollTrigger);

function StageTelemetryGraphic({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 280 130" className="w-full h-full">
        <defs>
          <radialGradient id="g0" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C6F29D" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#C6F29D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="280" height="130" fill="#031613" />
        <circle cx="140" cy="65" r="46" fill="url(#g0)" />
        <circle cx="140" cy="65" r="40" fill="none" stroke="#C6F29D" strokeOpacity="0.25" strokeDasharray="3 4" />
        <circle cx="140" cy="65" r="22" fill="none" stroke="#C6F29D" strokeOpacity="0.52" />
        <line x1="65" y1="65" x2="215" y2="65" stroke="#C6F29D" strokeOpacity="0.2" />
        <line x1="140" y1="18" x2="140" y2="112" stroke="#C6F29D" strokeOpacity="0.2" />
        <circle cx="140" cy="65" r="4.5" fill="#C6F29D" />
        <circle cx="164" cy="48" r="2.8" fill="#e5fbd0" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 280 130" className="w-full h-full">
        <rect width="280" height="130" fill="#031613" />
        <ellipse cx="140" cy="65" rx="78" ry="25" fill="none" stroke="#C6F29D" strokeOpacity="0.32" transform="rotate(-14 140 65)" />
        <ellipse cx="140" cy="65" rx="78" ry="25" fill="none" stroke="#C6F29D" strokeOpacity="0.55" transform="rotate(14 140 65)" />
        <circle cx="140" cy="65" r="13" fill="#C6F29D" fillOpacity="0.15" stroke="#C6F29D" />
        <circle cx="75" cy="50" r="3.5" fill="#C6F29D" />
        <circle cx="205" cy="80" r="3.5" fill="#e5fbd0" />
        <circle cx="140" cy="65" r="3.5" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 280 130" className="w-full h-full">
      <defs>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C6F29D" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#C6F29D" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="280" height="130" fill="#031613" />
      <path d="M 24 106 C 75 100, 118 82, 162 56 C 198 36, 224 26, 256 18 L 256 114 L 24 114 Z" fill="url(#g2)" />
      <path d="M 24 106 C 75 100, 118 82, 162 56 C 198 36, 224 26, 256 18" fill="none" stroke="#C6F29D" strokeWidth="2.2" />
      <circle cx="256" cy="18" r="4.5" fill="#C6F29D" />
    </svg>
  );
}

export default function ApproachWaveSection() {
  const wrapperRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<number>(0);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          if (p < 0.34) {
            setActiveStage(0);
          } else if (p < 0.67) {
            setActiveStage(1);
          } else {
            setActiveStage(2);
          }
        },
      });

      return () => st.kill();
    }, wrapper);

    return () => ctx.revert();
  }, []);

  const scrollToStage = (idx: number) => {
    setActiveStage(idx);
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const progressTargets = [0.15, 0.50, 0.85];
    const targetScroll =
      wrapper.offsetTop + progressTargets[idx] * (wrapper.offsetHeight - window.innerHeight);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (target: number, opts?: object) => void } }).__lenis;
    if (lenis) {
      lenis.scrollTo(targetScroll, { duration: 1.1 });
    } else {
      window.scrollTo({ top: targetScroll, behavior: "smooth" });
    }
  };

  return (
    <section
      id="approach"
      ref={wrapperRef}
      className="relative h-[380vh] bg-[#041d1a]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between">
        {/* Realtime 3D Undulating Particle Terrain + Bokeh */}
        <ParticleWaveCanvas progressRef={progressRef} />

        {/* Subtle footer-green vertical gradient scrim */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(4,29,26,0.72) 0%, rgba(4,29,26,0.16) 38%, rgba(4,29,26,0.24) 76%, rgba(4,29,26,0.92) 100%)",
          }}
        />

        {/* Pinned Top-Left Header: Full ARKAF Method Identity */}
        <div className="relative z-20 w-full max-w-[1380px] mx-auto px-5 sm:px-10 pt-16 sm:pt-22">
          <div className="inline-flex items-center gap-2 font-mono-label text-[9.5px] sm:text-[11px] text-[#C6F29D] mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C6F29D]" />
            <span>{ARKAF_METHOD_HEADER.badge}</span>
          </div>
          <h2 className="text-[clamp(1.1rem,2.35vw,2.2rem)] font-medium tracking-[-0.035em] uppercase leading-[1.12] max-w-3xl">
            <span className="text-white">{ARKAF_METHOD_HEADER.line1} </span>
            <span className="text-[#C6F29D] neon-text-glow">
              {ARKAF_METHOD_HEADER.line2Accent}
            </span>
          </h2>
        </div>

        {/* Center Stacked Words & Stage Controls */}
        <div className="relative z-20 w-full max-w-[1380px] mx-auto px-5 sm:px-10 flex-1 flex flex-col justify-between lg:justify-center lg:items-center pt-2 pb-4 lg:py-0 lg:pb-6">
          {/* Center Stacked Words (interactive clickable buttons) */}
          <div className="text-center select-none z-10 my-auto lg:my-0 flex flex-col items-center">
            {APPROACH_STAGES.map((stage, idx) => {
              const isActive = activeStage === idx;
              return (
                <button
                  key={stage.word}
                  type="button"
                  onClick={() => scrollToStage(idx)}
                  aria-label={`Jump to stage ${stage.word}`}
                  className={`block text-[clamp(1.65rem,4.7vw,4.35rem)] font-medium tracking-[-0.038em] leading-[1.06] uppercase transition-all duration-300 cursor-pointer focus:outline-none ${
                    isActive
                      ? "text-[#C6F29D] scale-100 drop-shadow-[0_0_24px_rgba(198,242,157,0.35)]"
                      : "text-white/30 hover:text-white/65 scale-[0.97]"
                  }`}
                >
                  {stage.word}
                </button>
              );
            })}

            <div className="mt-2.5 sm:mt-5 inline-flex items-center gap-2 text-[clamp(0.76rem,1.2vw,1.08rem)] text-[#d5eebc] font-light">
              <span>Each essential. Each in</span>
              <span className="rounded-full border border-[#C6F29D]/40 bg-[#041d1a]/65 backdrop-blur-sm px-3 py-0.5 text-[0.88em] text-[#C6F29D] font-normal">
                sync.
              </span>
            </div>
          </div>

          {/* Mobile/Tablet Docked Card Slot */}
          <div className="lg:hidden w-full max-w-md mx-auto mt-2 flex flex-col items-center">
            <div className="flex items-center justify-center gap-2 mb-2 z-30">
              {APPROACH_STAGES.map((s, idx) => (
                <button
                  key={s.word}
                  type="button"
                  onClick={() => scrollToStage(idx)}
                  className={`px-3 py-1.5 rounded-full font-mono-label text-[9px] font-semibold transition-all cursor-pointer ${
                    activeStage === idx
                      ? "bg-[#C6F29D] text-[#03120b] border border-[#d9f9b8]/50 shadow-[0_4px_12px_rgba(198,242,157,0.2)] scale-105"
                      : "bg-[#041d1a]/90 text-white/65 border border-white/15 hover:text-[#C6F29D] hover:border-[#C6F29D]/50"
                  }`}
                >
                  {s.num} {s.word}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 w-full">
              {APPROACH_STAGES.map((stage, idx) => {
                const isActive = activeStage === idx;
                return (
                  <div
                    key={stage.num}
                    className={`col-start-1 row-start-1 transition-all duration-500 ease-out ${
                      isActive
                        ? "opacity-100 translate-y-0 pointer-events-auto z-10"
                        : "opacity-0 translate-y-4 pointer-events-none z-0"
                    }`}
                  >
                    <div
                      data-lenis-prevent
                      className="rounded-[16px] border border-[#C6F29D]/20 bg-[#041d1a]/94 backdrop-blur-xl p-3.5 sm:p-4 shadow-[0_18px_40px_rgba(0,0,0,0.65)] max-h-[45dvh] overflow-y-auto"
                    >
                      <div className="relative h-[58px] rounded-[10px] overflow-hidden border border-white/10 mb-2.5 bg-[#031613]">
                        <StageTelemetryGraphic index={idx} />
                        <span className="absolute bottom-1 inset-x-0 text-center font-mono-label text-[8px] text-[#C6F29D]/90">
                          {stage.previewLabel}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {stage.steps.map((st, sIdx) => (
                          <div
                            key={st.step}
                            className={sIdx > 0 ? "pt-2 border-t border-white/10" : ""}
                          >
                            <div className="inline-flex items-center gap-1.5 font-mono-label text-[8.5px] text-[#C6F29D] mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C6F29D]" />
                              <span>
                                {st.step} — {st.name}
                              </span>
                            </div>
                            <h3 className="text-xs sm:text-sm font-semibold text-white leading-snug">
                              {st.lead}
                            </h3>
                            <p className="mt-0.5 text-[11px] sm:text-xs text-[#d5eebc]/80 font-light leading-relaxed">
                              {st.desc}
                            </p>
                          </div>
                        ))}
                      </div>

                      {stage.isRepeat && (
                        <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-end">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C6F29D]/15 border border-[#C6F29D]/40 px-2.5 py-0.5 font-mono-label text-[8.5px] font-semibold text-[#C6F29D]">
                            ↻ {ARKAF_METHOD_HEADER.repeatLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Alternating Floating Cards */}
          {APPROACH_STAGES.map((stage, idx) => {
            const isActive = activeStage === idx;
            const sideClass =
              stage.side === "right"
                ? "right-8 xl:right-10 left-auto"
                : "left-8 xl:left-10 right-auto";

            return (
              <div
                key={stage.num}
                onClick={() => scrollToStage(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && scrollToStage(idx)}
                className={`hidden lg:block absolute top-[55%] -translate-y-1/2 w-[335px] xl:w-[375px] ${sideClass} z-20 cursor-pointer transition-all duration-500 ease-out ${
                  isActive
                    ? "opacity-100 -translate-y-1/2 pointer-events-auto"
                    : "opacity-0 translate-y-[-43%] pointer-events-none"
                }`}
              >
                <div
                  data-lenis-prevent
                  className="rounded-[18px] border border-[#C6F29D]/20 bg-[#041d1a]/92 backdrop-blur-xl p-4 xl:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.68)] hover:border-[#C6F29D]/60 transition-colors max-h-[68dvh] overflow-y-auto"
                >
                  <div className="relative h-[88px] xl:h-[104px] rounded-[12px] overflow-hidden border border-white/10 mb-3 bg-[#031613]">
                    <StageTelemetryGraphic index={idx} />
                    <span className="absolute bottom-2 inset-x-0 text-center font-mono-label text-[8.5px] text-[#C6F29D]/85">
                      {stage.previewLabel}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {stage.steps.map((st, sIdx) => (
                      <div
                        key={st.step}
                        className={sIdx > 0 ? "pt-2.5 border-t border-white/10" : ""}
                      >
                        <div className="inline-flex items-center gap-1.5 font-mono-label text-[9px] text-[#C6F29D] mb-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C6F29D]" />
                          <span>
                            {st.step} — {st.name}
                          </span>
                        </div>
                        <h3 className="text-[13.5px] xl:text-[15px] font-semibold text-white leading-snug">
                          {st.lead}
                        </h3>
                        <p className="mt-0.5 text-[11.5px] xl:text-[12.5px] text-[#d5eebc]/80 font-light leading-relaxed">
                          {st.desc}
                        </p>
                      </div>
                    ))}
                  </div>

                  {stage.isRepeat && (
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-end">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C6F29D]/15 border border-[#C6F29D]/40 px-2.5 py-0.5 font-mono-label text-[9px] font-semibold text-[#C6F29D]">
                        ↻ {ARKAF_METHOD_HEADER.repeatLabel}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
