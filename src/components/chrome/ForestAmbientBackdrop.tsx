"use client";

/**
 * Persistent site-wide Deep Botanical Pine-Emerald color gradient backdrop
 * matching the client's exact #031c19 -> #041f1a -> #052015 color scheme across all pages.
 */
export default function ForestAmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#041f1a] select-none"
    >
      {/* Smooth deep botanical emerald gradient progression across viewport */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #031c19 0%, #041f1a 38%, #041f18 72%, #052015 100%)",
        }}
      />

      {/* Ultra-subtle center ambient depth glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 74% 58% at 50% 44%, rgba(20, 248, 132, 0.045), rgba(198, 241, 157, 0.025) 45%, transparent 78%)",
        }}
      />
    </div>
  );
}
