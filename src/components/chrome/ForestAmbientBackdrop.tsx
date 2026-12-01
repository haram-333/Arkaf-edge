"use client";

/**
 * Persistent site-wide Deep Botanical Forest backdrop matching the client's
 * signature emerald-pine aesthetic (#031916 -> #041f18 -> #0b2316) with subtle
 * soft-focus swaying botanical foliage underneath every dark section.
 */
export default function ForestAmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#031916] select-none"
    >
      {/* Softly diffused swaying botanical moss & leaves matching footer tone */}
      <video
        src="/videos/loop2.webm"
        poster="/images/sustainability-landscape.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-cover object-[50%_75%] scale-[1.06] opacity-[0.62] brightness-[0.58] contrast-[1.14] saturate-[1.38] blur-[3px]"
      />

      {/* Subtle emerald atmospheric drift mist on wider viewports */}
      <video
        src="/videos/clouds-fog.webm"
        autoPlay
        loop
        muted
        playsInline
        preload="none"
        className="hidden sm:block absolute inset-0 w-full h-full object-cover opacity-[0.12] mix-blend-screen [filter:hue-rotate(110deg)_saturate(1.5)]"
      />

      {/* Unified forest pine color wash & vignette matching #031916 -> #041f18 -> #0b2316 -> #051a11 */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(3, 25, 22, 0.80) 0%, rgba(4, 31, 24, 0.68) 38%, rgba(11, 35, 22, 0.60) 72%, rgba(5, 26, 17, 0.84) 100%)",
        }}
      />

      {/* Warm botanical center luminescence */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 74% 58% at 50% 44%, rgba(198, 241, 157, 0.09), rgba(20, 248, 132, 0.035) 45%, transparent 78%)",
        }}
      />
    </div>
  );
}
