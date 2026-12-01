import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen relative z-30 bg-transparent text-white flex flex-col items-center justify-center px-6 text-center overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(20,248,132,0.18), transparent 55%)",
        }}
      />
      <div className="mb-6 relative z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logos/arkaf-seal-light.png"
          alt="ARKAF Edge"
          className="w-16 h-16 object-contain"
        />
      </div>
      <span className="font-mono-label text-[11px] px-4 py-1.5 rounded-full border border-[#14f884]/40 text-[#14f884] bg-[#072624]/60 mb-8 relative z-10">
        404 — OFF THE MAP
      </span>
      <h1 className="text-4xl sm:text-6xl font-medium tracking-[-0.035em] max-w-2xl leading-[1.05] relative z-10">
        You&apos;ve wandered{" "}
        <span className="text-[#14f884] neon-text-glow">off the edge.</span>
      </h1>
      <p className="mt-5 text-[#b8c7c2] text-base sm:text-lg max-w-md font-light relative z-10">
        Apparently even good explorers take a wrong turn.
      </p>
      <Link
        href="/"
        className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#6bbf94] hover:bg-[#7cd0a5] text-[#03120b] border border-[#8cd8b1]/35 font-mono-label text-xs font-semibold px-7 py-3.5 neon-box-glow hover:scale-[1.03] transition-all relative z-10"
      >
        BACK TO ARKAF EDGE →
      </Link>
    </main>
  );
}
