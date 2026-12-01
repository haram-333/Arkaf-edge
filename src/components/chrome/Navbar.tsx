"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { Menu, X, ArrowUpRight, Sparkles, Sun, Moon } from "lucide-react";
import { LANDING_READY_EVENT } from "@/components/chrome/LandingLoader";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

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
  const headerRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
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

  // Lock background scroll cleanly (scrollbar-gutter: stable in CSS + fixed-header width guard)
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const header = headerRef.current;
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis;

    if (!menuOpen) {
      html.style.overflow = "";
      body.style.overflow = "";
      html.style.overscrollBehavior = "";
      body.style.overscrollBehavior = "";
      if (header) header.style.right = "";
      lenis?.start();
      return;
    }

    const headerWidthBefore = header?.getBoundingClientRect().width ?? 0;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    lenis?.stop();

    if (header) {
      const headerWidthAfter = header.getBoundingClientRect().width;
      const diff = headerWidthAfter - headerWidthBefore;
      if (diff > 0.25) {
        header.style.right = `${diff}px`;
      }
    }

    const preventBgScroll = (e: WheelEvent | TouchEvent) => {
      const drawer = drawerRef.current;
      const target = e.target as Node | null;
      const inDrawer = drawer && target && drawer.contains(target);
      if (!inDrawer || drawer.scrollHeight <= drawer.clientHeight) {
        e.preventDefault();
      }
    };

    document.addEventListener("wheel", preventBgScroll, { passive: false });
    document.addEventListener("touchmove", preventBgScroll, { passive: false });

    return () => {
      document.removeEventListener("wheel", preventBgScroll);
      document.removeEventListener("touchmove", preventBgScroll);
      html.style.overflow = "";
      body.style.overflow = "";
      html.style.overscrollBehavior = "";
      body.style.overscrollBehavior = "";
      if (header) header.style.right = "";
      lenis?.start();
    };
  }, [menuOpen]);

  // Choreographed navbar reveal animation synchronized with Hero on `/`
  useIsomorphicLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    if (pathname !== "/") {
      gsap.set(header, { clearProps: "transform,opacity" });
      gsap.set(header.querySelectorAll("[data-nav-reveal]"), {
        clearProps: "transform,opacity",
      });
      return;
    }

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const innerItems = Array.from(header.querySelectorAll("[data-nav-reveal]"));

    if (prefersReduced) {
      gsap.set([header, ...innerItems], { clearProps: "transform,opacity" });
      return;
    }

    let revealed = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let onReady: (() => void) | null = null;

    const ctx = gsap.context(() => {
      gsap.set(header, { y: -24, opacity: 0 });
      gsap.set(innerItems, { y: -8, opacity: 0 });

      const playNavReveal = (delaySec: number) => {
        if (revealed) return;
        revealed = true;
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        if (onReady) {
          window.removeEventListener(LANDING_READY_EVENT, onReady);
        }

        const tl = gsap.timeline({ delay: delaySec });
        tl.to(header, {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }).to(
          innerItems,
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          "-=0.45"
        );
      };

      const win = window as unknown as { __arkafHomeLoaded?: boolean };
      if (win.__arkafHomeLoaded) {
        playNavReveal(0.03);
      } else {
        onReady = () => playNavReveal(0.14);
        window.addEventListener(LANDING_READY_EVENT, onReady, { once: true });
        fallbackTimer = setTimeout(() => playNavReveal(0.05), 3200);
      }
    }, header);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (onReady) window.removeEventListener(LANDING_READY_EVENT, onReady);
      ctx.revert();
    };
  }, [pathname]);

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
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
      document.body.style.overscrollBehavior = "";
      const el = document.getElementById(hash);
      if (el) {
        const lenis = (window as unknown as { __lenis?: { start: () => void; scrollTo: (t: HTMLElement, o?: object) => void } }).__lenis;
        if (lenis) {
          lenis.start();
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
      {/* Adaptive Frosted Navbar matching footer forest palette and #C6F29D accents */}
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-[60] px-4 sm:px-9 py-3 sm:py-3.5 flex items-center justify-between transition-[background,border-color,box-shadow] duration-300 ${
          lightSurface
            ? "liquid-glass-nav-light"
            : isScrolled || menuOpen
              ? "liquid-glass-nav"
              : "bg-gradient-to-b from-[#041d1a]/82 via-[#041d1a]/38 to-transparent border-b border-transparent"
        }`}
      >
        {/* Brand Lockup using transparent upscaled ARKAF crest variation matched to nav background */}
        <Link
          href="/"
          data-nav-reveal
          className="inline-flex items-center gap-2.5 group focus:outline-none"
        >
          <span
            className={`relative w-9 h-9 rounded-full flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105 ${
              lightSurface
                ? "bg-[#093524]/8 border border-[#093524]/15"
                : "bg-[#C6F29D]/[0.08] border border-[#C6F29D]/35"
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
            <span className={lightSurface ? "text-[#06a65a]" : "text-[#C6F29D]"}>
              EDGE.
            </span>
          </span>
        </Link>

        {/* Right Controls */}
        <div data-nav-reveal className="flex items-center gap-2.5">
          <Link
            href="/contact"
            className={`hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono-label text-[9.5px] font-semibold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${
              lightSurface
                ? "bg-[#C6F29D] hover:bg-[#d5f8b3] border border-[#093524]/20 text-[#03120b]"
                : "bg-[#C6F29D] hover:bg-[#d5f8b3] border border-[#d9f9b8]/45 text-[#03120b] shadow-[0_4px_14px_rgba(0,0,0,0.28)]"
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0 text-[#03120b]" />
            <span>START A PROJECT</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light/dark section"
            className={`w-8 h-8 rounded-full hidden sm:flex items-center justify-center border transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 ${
              lightSurface
                ? "bg-[#093524]/[0.07] hover:bg-[#093524]/[0.14] border-[#093524]/20 text-[#086e3f]"
                : "bg-white/[0.06] hover:bg-white/[0.12] border-[#C6F29D]/25 hover:border-[#C6F29D]/65 text-[#C6F29D]"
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
                : "bg-white/[0.06] hover:bg-white/[0.12] border-[#C6F29D]/25 hover:border-[#C6F29D]/65 text-[#C6F29D]"
            }`}
          >
            {menuOpen ? (
              <X className="w-3.5 h-3.5 text-[#C6F29D]" />
            ) : (
              <Menu className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Subtle bottom-edge scroll progress hairline (leaves top edge clear for RouteProgressBar) */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] opacity-65 overflow-hidden">
          <div
            ref={barRef}
            className="w-full h-full origin-left bg-[#C6F29D] will-change-transform"
            style={{
              transform: "scaleX(0)",
              boxShadow: "0 0 8px rgba(198, 242, 157, 0.65)",
            }}
          />
        </div>
      </header>

      {/* Fullscreen Navigation Drawer */}
      <div
        ref={drawerRef}
        data-lenis-prevent
        className={`fixed inset-0 z-[55] h-[100dvh] bg-[#041d1a]/96 backdrop-blur-xl transition-opacity duration-500 flex flex-col justify-between px-6 sm:px-14 pt-24 sm:pt-28 pb-8 sm:pb-10 overflow-y-auto overscroll-contain ${
          menuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <nav className="max-w-6xl w-full mx-auto my-auto grid grid-cols-1 md:grid-cols-2 md:grid-flow-col md:grid-rows-5 gap-x-14 lg:gap-x-24 gap-y-2 sm:gap-y-3.5 py-4">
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
                className={`group flex items-center gap-4 sm:gap-5 py-3 sm:py-3.5 border-b transition-colors ${
                  isActive
                    ? "border-[#C6F29D]"
                    : "border-white/10 hover:border-[#C6F29D]/65"
                }`}
              >
                <span className="w-6 shrink-0 font-mono-label text-[10.5px] sm:text-[11px] text-[#C6F29D]/80 group-hover:text-[#C6F29D]">
                  {item.num}
                </span>
                <span
                  className={`text-xl sm:text-2xl lg:text-[26px] font-medium tracking-[-0.025em] sm:whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-[#C6F29D]"
                      : "text-white group-hover:text-[#C6F29D]"
                  }`}
                >
                  {item.label}
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0 ml-auto text-white/30 group-hover:text-[#C6F29D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </Link>
            );
          })}
        </nav>

        <div className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/10 text-xs text-[#d5eebc]/80">
          <p className="font-mono-label text-[11px]">
            GROWTH SHOULD LEAVE SOMETHING GOOD BEHIND.
          </p>
          <a
            href="mailto:hello@arkafedge.com"
            className="font-mono-label text-[11px] text-[#C6F29D] hover:underline"
          >
            hello@arkafedge.com
          </a>
        </div>
      </div>
    </>
  );
}
