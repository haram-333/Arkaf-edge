"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import ParticleWaveCanvas from "@/components/canvas/ParticleWaveCanvas";
import { BRAND_STATEMENT } from "@/data/content";

gsap.registerPlugin(ScrollTrigger);

export default function WhoWeAreSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const waveProgressRef = useRef<number>(0.25);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          waveProgressRef.current = 0.15 + self.progress * 0.7;
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="who-we-are"
      ref={sectionRef}
      className="relative z-30 min-h-[90vh] flex flex-col items-center justify-center text-center px-4 sm:px-8 py-24 sm:py-32 bg-[#041d1a] text-white overflow-hidden"
    >
      {/* Interactive 3D Particle Terrain + Bokeh Background */}
      <ParticleWaveCanvas progressRef={waveProgressRef} />

      {/* Subtle botanical forest readability vignette matching footer tone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse 68% 65% at 50% 50%, rgba(4,29,26,0.34) 0%, rgba(4,29,26,0.56) 58%, rgba(4,29,26,0.92) 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center justify-center">
        <span className="inline-block rounded-[5px] bg-[#C6F29D] text-[#03120b] border border-[#d9f9b8]/50 font-mono-label text-[9px] sm:text-[10px] font-semibold px-3 py-1 mb-2.5 sm:mb-3 shadow-[0_4px_14px_rgba(198,242,157,0.18)]">
          {BRAND_STATEMENT.badge}
        </span>

        <h2 className="text-[clamp(1.75rem,3.8vw,3.2rem)] font-medium tracking-[-0.035em] leading-[1.08] max-w-3xl uppercase">
          <span className="block text-white">{BRAND_STATEMENT.headlineWhite}</span>
          <span className="block text-[#C6F29D] neon-text-glow">
            {BRAND_STATEMENT.headlineGreen}
          </span>
        </h2>

        <div className="mt-4 sm:mt-5 max-w-2xl space-y-2.5 text-center">
          {BRAND_STATEMENT.paragraphs.map((para, i) => (
            <p
              key={i}
              className={`text-[clamp(0.85rem,1.15vw,1.02rem)] leading-relaxed ${
                i === BRAND_STATEMENT.paragraphs.length - 1
                  ? "text-[#C6F29D] font-semibold text-[clamp(0.92rem,1.25vw,1.08rem)]"
                  : "text-[#d5eebc]/85 font-light"
              }`}
            >
              {para}
            </p>
          ))}
        </div>

        <div className="mt-6 sm:mt-8 flex items-center gap-3">
          <a
            href="#impact"
            className="inline-flex items-center justify-center gap-2.5 rounded-full border border-[#d9f9b8]/50 bg-[#C6F29D] px-6 sm:px-8 py-3.5 sm:py-4 font-mono-label text-[10.5px] sm:text-[11.5px] font-semibold text-[#03120b] shadow-[0_4px_14px_rgba(0,0,0,0.3)] hover:bg-[#d5f8b3] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>OUR COMMITMENT TO IMPACT</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </a>
        </div>
      </div>
    </section>
  );
}
