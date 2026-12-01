"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SELECTED_ECOSYSTEM_CONTENT } from "@/data/content";

export default function SelectedEcosystemSection() {
  return (
    <section
      id="ecosystem"
      className="relative bg-[#041d1a] text-white py-14 sm:py-22 border-t border-white/15"
    >
      <div className="max-w-[1140px] mx-auto px-5 sm:px-10">
        {/* Header */}
        <div className="mb-10 sm:mb-12">
          <span className="inline-block rounded-full border border-[#C6F29D]/30 bg-[#05231d] font-mono-label text-[9.5px] sm:text-[10px] text-[#C6F29D] px-3.5 py-1.5 mb-4">
            {SELECTED_ECOSYSTEM_CONTENT.badge}
          </span>
          <h2 className="text-[clamp(1.85rem,4vw,3.4rem)] font-medium tracking-[-0.038em] leading-[1.02] uppercase">
            <span className="block text-white">
              {SELECTED_ECOSYSTEM_CONTENT.headlineWhite}
            </span>
            <span className="block text-[#C6F29D] neon-text-glow">
              {SELECTED_ECOSYSTEM_CONTENT.headlineGreen}
            </span>
          </h2>
        </div>

        {/* Modern 6-Col Interactive Bento Grid (3 + 2 Asymmetric Layout) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5">
          {SELECTED_ECOSYSTEM_CONTENT.items.map((item, idx) => {
            const isHeroTile = idx === 4;
            const spanClass =
              idx < 3
                ? "lg:col-span-2"
                : idx === 3
                ? "lg:col-span-3"
                : "sm:col-span-2 lg:col-span-3";

            return (
              <Link
                key={item.num}
                href={item.href}
                className={`group relative rounded-[22px] overflow-hidden p-6 sm:p-8 min-h-[210px] sm:min-h-[235px] flex flex-col justify-between transition-all duration-500 hover:-translate-y-1 ${spanClass} ${
                  isHeroTile
                    ? "bg-[#C6F29D] text-[#03120b] border border-[#C6F29D] shadow-[0_20px_50px_rgba(198,242,157,0.18)]"
                    : "liquid-glass text-white hover:border-[#C6F29D]/60"
                }`}
              >
                {/* Decorative Architectural Corner Graphic */}
                {idx === 2 && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/art-03.jpg?v=2"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 group-hover:scale-105 transition-all duration-700"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041d1a] via-[#041d1a]/75 to-transparent" />
                  </>
                )}

                <div className="relative z-10 flex items-center justify-between">
                  <span
                    className={`font-mono-label text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      isHeroTile
                        ? "border-[#03120b]/25 bg-white/45 text-[#03120b]"
                        : "border-[#C6F29D]/35 bg-[#C6F29D]/10 text-[#C6F29D]"
                    }`}
                  >
                    {item.num}
                  </span>

                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${
                      isHeroTile
                        ? "bg-[#03120b] text-[#C6F29D]"
                        : "bg-white/5 text-[#C6F29D] group-hover:bg-[#C6F29D] group-hover:text-[#03120b]"
                    }`}
                  >
                    {isHeroTile ? (
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                </div>

                <p
                  className={`relative z-10 font-medium tracking-[-0.03em] leading-[1.15] mt-8 ${
                    isHeroTile
                      ? "text-xl sm:text-2xl lg:text-[26px] text-[#03120b]"
                      : "text-xl sm:text-2xl text-white group-hover:text-[#C6F29D] transition-colors"
                  }`}
                >
                  {item.line}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
