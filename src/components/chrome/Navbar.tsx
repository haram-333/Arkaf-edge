"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { Menu, X, ArrowUpRight, Sparkles, Sun, Moon } from "lucide-react";

const NAV_LINKS = [
  { num: "01", label: "Home", href: "/" },
  { num: "02", label: "Sustainability", href: "/discover#sustainability" },
  { num: "03", label: "Who We Are", href: "/discover#who-we-are" },
  { num: "04", label: "Services", href: "/services" },
  { num: "05", label: "The ARKAF Edge", href: "/discover#phenomenon" },
  { num: "06", label: "Our Approach", href: "/services#approach" },
  { num: "07", label: "Impact & Numbers", href: "/discover#impact" },
  { num: "08", label: "Featured Work", href: "/work" },
  { num: "09", label: "Edge Notes", href: "/insights" },
  { num: "10", label: "Start a Project", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const barRef = useRef<HTMLDivElement | null>(null);
  const [isLight, setIsLight] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close drawer on route change or Escape key
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    if (!isLight) {
      const phen = document.querySelector("#phenomenon") as HTMLElement | null;
      if (phen) {
        (window as unknown as { __lenis?: { scrollTo: (target: HTMLElement, opts?: object) => void } }).__lenis?.scrollTo(phen, { duration: 1.2 });
      } else {
        router.push("/discover#phenomenon");
      }
    } else {
      const topEl =
        (document.querySelector("#sustainability") as HTMLElement | null) ||
        (document.querySelector("#hero") as HTMLElement | null);
      if (topEl) {
        (window as unknown as { __lenis?: { scrollTo: (target: HTMLElement, opts?: object) => void } }).__lenis?.scrollTo(topEl, { duration: 1.2 });
      } else {
        router.push("/");
      }
    }
  };

  useEffect(() => {
    let lastIsLight = false;
    let lastScrolled = false;
    let frameCounter = 0;

    // Immediately re-evaluate light/dark polarity on route transitions
    const checkLightSections = () => {
      const lightSections =
        document.querySelectorAll<HTMLElement>('[data-theme="light"]');
      let overLight = false;
      lightSections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= 64 && rect.bottom >= 32) {
          overLight = true;
        }
      });
      if (overLight !== lastIsLight) {
        lastIsLight = overLight;
        setIsLight(overLight);
      }
    };

    const tick = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct =
        docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${pct})`;
      }

      const scrolledNow = window.scrollY > 12;
      if (scrolledNow !== lastScrolled) {
        lastScrolled = scrolledNow;
        setIsScrolled(scrolledNow);
      }

      frameCounter++;
      if (frameCounter % 4 === 0) {
        checkLightSections();
      }
    };

    checkLightSections();
    tick();
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [pathname]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    setMenuOpen(false);
    const [targetPath, hash] = href.split("#");
    const normTarget = targetPath || "/";
    if (normTarget === pathname && hash) {
      e.preventDefault();
      const el = document.getElementById(hash);
      if (el) {
        const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: object) => void } }).__lenis;
        if (lenis) {
          lenis.scrollTo(el, { duration: 1.2 });
        } else {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }
    }
  };

  const lightSurface = isLight && !menuOpen;

  return (
    <>
      {/* Adaptive Frosted Navbar switching cleanly between weightless top fade, dark frost, and light frost */}
      <header
        className={`fixed top-0 left-0 right-0 z-[60] px-4 sm:px-9 py-3 sm:py-3.5 flex items-center justify-between transition-all duration-300 ${
          lightSurface
            ? "liquid-glass-nav-light"
            : isScrolled || menuOpen
              ? "liquid-glass-nav"
              : "bg-gradient-to-b from-[#031916]/80 via-[#041f18]/32 to-transparent border-b border-transparent"
        }`}
      >
        {/* Brand Lockup using transparent upscaled ARKAF crest variation matched to nav background */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 group focus:outline-none"
        >
          <span
            className={`relative w-9 h-9 rounded-full flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105 ${
              lightSurface
                ? "bg-[#093524]/8 border border-[#093524]/15"
                : "bg-white/[0.06] border border-[#6bbf94]/35"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightSurface ? "/logos/arkaf-mark-green.png" : "/logos/arkaf-mark-white.png"}
              alt="ARKAF Edge logo"
              className="w-6 h-6 object-contain"
            />
          </span>
          <span className="font-semibold tracking-[-0.03em] text-[16px] sm:text-[17px] leading-none">
            <span
              className={`transition-colors duration-300 ${
                lightSurface ? "text-[#091412]" : "text-white"
              }`}
            >
              ARKAF
            </span>
            <span className={lightSurface ? "text-[#06a65a]" : "text-[#14f884]"}>
              EDGE.
            </span>
          </span>
        </Link>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/contact"
            className={`hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono-label text-[9.5px] font-semibold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${
              lightSurface
                ? "bg-[#093524]/[0.08] hover:bg-[#093524]/[0.14] border border-[#093524]/20 text-[#083823] hover:text-[#042416]"
                : "bg-white/[0.06] hover:bg-white/[0.11] border border-[#6bbf94]/35 hover:border-[#14f884]/60 text-[#c9f0db] hover:text-[#eafff4]"
            }`}
          >
            <Sparkles
              className={`w-3 h-3 shrink-0 ${
                lightSurface ? "text-[#096b3d]" : "text-[#14f884]"
              }`}
            />
            <span>START A PROJECT</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light/dark section"
            className={`w-8 h-8 rounded-full hidden sm:flex items-center justify-center border transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 ${
              lightSurface
                ? "bg-[#093524]/[0.07] hover:bg-[#093524]/[0.14] border-[#093524]/20 text-[#086e3f]"
                : "bg-white/[0.06] hover:bg-white/[0.12] border-white/15 hover:border-[#14f884]/55 text-[#14f884]"
            }`}
          >
            {isLight ? (
              <Moon className="w-3.5 h-3.5" />
            ) : (
              <Sun className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 ${
              lightSurface
                ? "bg-[#093524]/[0.07] hover:bg-[#093524]/[0.14] border-[#093524]/20 text-[#091412]"
                : "bg-white/[0.06] hover:bg-white/[0.12] border-white/15 hover:border-[#14f884]/55 text-white"
            }`}
          >
            {menuOpen ? (
              <X className="w-3.5 h-3.5 text-[#14f884]" />
            ) : (
              <Menu className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Subtle bottom-edge scroll progress hairline (leaves top edge clear for RouteProgressBar) */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] opacity-65 overflow-hidden">
          <div
            ref={barRef}
            className="w-full h-full origin-left bg-[#14f884] will-change-transform"
            style={{
              transform: "scaleX(0)",
              boxShadow: "0 0 8px rgba(20, 248, 132, 0.65)",
            }}
          />
        </div>
      </header>

      {/* Fullscreen Navigation Drawer */}
      <div
        className={`fixed inset-0 z-[55] bg-[#031916]/95 backdrop-blur-xl transition-all duration-500 flex flex-col justify-between px-5 sm:px-14 pt-24 sm:pt-28 pb-8 sm:pb-10 overflow-y-auto ${
          menuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between mb-6 sm:mb-8 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            {/* White-circle seal badge pairs crisply against deep obsidian drawer backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/arkaf-seal-light.png"
              alt="ARKAF Edge Pvt. Ltd. seal"
              className="w-11 h-11 sm:w-12 sm:h-12 object-contain"
            />
            <div>
              <span className="block font-mono-label text-[9.5px] text-[#6bbf94] tracking-[0.16em]">
                NAVIGATION DIRECTORY
              </span>
              <span className="text-xs sm:text-sm text-white/75 font-light">
                Explore ARKAF Edge across dedicated sections
              </span>
            </div>
          </div>

          <Link
            href="/contact"
            onClick={() => setMenuOpen(false)}
            className="sm:hidden inline-flex items-center gap-1.5 rounded-full bg-[#6bbf94] text-[#03120b] font-mono-label text-[9.5px] font-semibold px-3.5 py-1.5"
          >
            START A PROJECT
          </Link>
        </div>

        <nav className="max-w-5xl w-full mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-2 sm:gap-y-4">
          {NAV_LINKS.map((item) => {
            const baseHref = item.href.split("#")[0] || "/";
            const isActive =
              baseHref === "/"
                ? pathname === "/"
                : pathname === baseHref && !item.href.includes("#");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className={`group flex items-baseline gap-4 py-2.5 sm:py-3 border-b transition-colors ${
                  isActive
                    ? "border-[#14f884]"
                    : "border-white/10 hover:border-[#14f884]"
                }`}
              >
                <span className="font-mono-label text-[10px] sm:text-[11px] text-[#14f884]">
                  {item.num}
                </span>
                <span
                  className={`text-xl sm:text-3xl font-medium tracking-[-0.03em] transition-colors ${
                    isActive
                      ? "text-[#14f884]"
                      : "text-white group-hover:text-[#14f884]"
                  }`}
                >
                  {item.label}
                </span>
                <ArrowUpRight className="w-4 h-4 ml-auto text-white/30 group-hover:text-[#14f884] transition-colors" />
              </Link>
            );
          })}
        </nav>

        <div className="max-w-5xl w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/10 text-xs text-[#b8c7c2]">
          <p className="font-mono-label text-[11px]">
            GROWTH SHOULD LEAVE SOMETHING GOOD BEHIND.
          </p>
          <a
            href="mailto:hello@arkafedge.com"
            className="font-mono-label text-[11px] text-[#14f884] hover:underline"
          >
            hello@arkafedge.com
          </a>
        </div>
      </div>
    </>
  );
}
