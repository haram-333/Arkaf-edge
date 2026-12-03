"use client";

import { useEffect, useRef } from "react";

interface MethodStageCanvasProps {
  activeStage: number;
  progressRef: React.MutableRefObject<number>;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
  maxRadius: number;
}

interface StarParticle {
  seed: number;
  orbit: number;
  speed: number;
  radiusScale: number;
  size: number;
  alpha: number;
}

const ACCENT_RGB = "198, 242, 157";
const ACCENT_BRIGHT_RGB = "229, 251, 208";
const WHITE_RGB = "255, 255, 255";

export default function MethodStageCanvas({
  activeStage,
  progressRef,
}: MethodStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStageRef = useRef<number>(activeStage);

  useEffect(() => {
    activeStageRef.current = activeStage;
  }, [activeStage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let rafId = 0;

    // Smoothed pointer state in normalized canvas space (0..1)
    const pointer = {
      nx: 0.5,
      ny: 0.5,
      targetNx: 0.5,
      targetNy: 0.5,
      engaged: false,
      lastMoveAt: 0,
    };

    const weights = [
      activeStageRef.current === 0 ? 1 : 0,
      activeStageRef.current === 1 ? 1 : 0,
      activeStageRef.current === 2 ? 1 : 0,
    ];

    const ripples: Ripple[] = [];

    const particles: StarParticle[] = Array.from({ length: 42 }, (_, i) => ({
      seed: i * 1.6180339,
      orbit: i % 3,
      speed: 0.24 + (i % 7) * 0.055,
      radiusScale: 0.72 + (i % 5) * 0.14,
      size: 1.1 + (i % 4) * 0.65,
      alpha: 0.28 + (i % 6) * 0.1,
    }));

    const updateSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 40 &&
        e.clientX <= rect.right + 40 &&
        e.clientY >= rect.top - 40 &&
        e.clientY <= rect.bottom + 40 &&
        rect.width > 0 &&
        rect.height > 0
      ) {
        pointer.targetNx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        pointer.targetNy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        pointer.engaged = true;
        pointer.lastMoveAt = performance.now();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }
      if (ripples.length >= 6) ripples.shift();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        age: 0,
        life: 1.15,
        maxRadius: Math.min(width, height) * 0.28,
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    const drawStageThink = (
      t: number,
      alpha: number,
      px: number,
      py: number,
      scrollP: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      const minDim = Math.min(width, height);
      const offsetX = (px - 0.5) * Math.min(width * 0.08, 64);
      const offsetY = (py - 0.5) * Math.min(height * 0.08, 52);
      const cx = width * 0.5 + offsetX * 0.45;
      const cy = height * 0.52 + offsetY * 0.45;

      const rOuter = minDim * (0.37 + Math.sin(t * 0.6) * 0.008);
      const rMid = rOuter * 0.62;
      const rInner = rOuter * 0.31;

      // Ambient sonar radial luminance halo
      const glow = ctx.createRadialGradient(cx, cy, rInner * 0.1, cx, cy, rOuter * 1.15);
      glow.addColorStop(0, `rgba(${ACCENT_RGB}, 0.16)`);
      glow.addColorStop(0.45, `rgba(${ACCENT_RGB}, 0.06)`);
      glow.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Sweeping radar cone synced with gentle idle time + scroll angle
      const sweepAngle = t * 0.55 + scrollP * Math.PI * 1.5;
      const coneSpread = 0.62;
      const coneGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rOuter);
      coneGrad.addColorStop(0, `rgba(${ACCENT_RGB}, 0.18)`);
      coneGrad.addColorStop(0.7, `rgba(${ACCENT_RGB}, 0.07)`);
      coneGrad.addColorStop(1, `rgba(${ACCENT_RGB}, 0.01)`);
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOuter, sweepAngle - coneSpread, sweepAngle);
      ctx.closePath();
      ctx.fill();

      // Sweep leading vector ray
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.42)`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * rOuter, cy + Math.sin(sweepAngle) * rOuter);
      ctx.stroke();

      // Fullscreen hairline crosshairs extending smoothly toward frame edges
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.14)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - rOuter * 1.65, cy);
      ctx.lineTo(cx + rOuter * 1.65, cy);
      ctx.moveTo(cx, cy - rOuter * 1.35);
      ctx.lineTo(cx, cy + rOuter * 1.35);
      ctx.stroke();

      // Rotating outer dashed sonar ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.09);
      ctx.setLineDash([5, 8]);
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.30)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      // Precision perimeter ticks around outer perimeter
      ctx.setLineDash([]);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const major = i % 3 === 0;
        const r1 = rOuter * (major ? 1.03 : 1.015);
        const r2 = rOuter * (major ? 1.085 : 1.045);
        ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${major ? 0.34 : 0.14})`;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Crisp inner reticle rings
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.42)`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(cx, cy, rMid, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.24)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + offsetX * 0.35, cy + offsetY * 0.35, rInner, 0, Math.PI * 2);
      ctx.stroke();

      // Interactive cursor bearing tracker vector + satellite reticle when engaged
      const mx = px * width;
      const my = py * height;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      if (pointer.engaged && dist > 16) {
        const bearing = Math.atan2(dy, dx);
        const lockR = Math.min(dist, rOuter * 1.15);
        const lx = cx + Math.cos(bearing) * lockR;
        const ly = cy + Math.sin(bearing) * lockR;

        ctx.strokeStyle = `rgba(${ACCENT_BRIGHT_RGB}, 0.22)`;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.45)`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(mx, my, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Orbiting beacon satellites matching the sonar artwork
      const beacons = [
        { r: rMid, angle: t * 0.42 - 0.65, size: 4.5, glow: 14 },
        { r: rOuter, angle: -t * 0.25 + 2.1, size: 3.4, glow: 10 },
      ];
      for (const b of beacons) {
        const bx = cx + Math.cos(b.angle) * b.r;
        const by = cy + Math.sin(b.angle) * b.r;
        const bg = ctx.createRadialGradient(bx, by, 0, bx, by, b.glow);
        bg.addColorStop(0, `rgba(${ACCENT_BRIGHT_RGB}, 0.9)`);
        bg.addColorStop(0.5, `rgba(${ACCENT_RGB}, 0.35)`);
        bg.addColorStop(1, "rgba(198, 242, 157, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, b.glow, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgb(${ACCENT_BRIGHT_RGB})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous center core pulse
      const pulse = 1 + Math.sin(t * 2.2) * 0.14;
      ctx.fillStyle = `rgba(${ACCENT_RGB}, 0.85)`;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.8 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawStageCreative = (
      t: number,
      alpha: number,
      px: number,
      py: number,
      scrollP: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      const minDim = Math.min(width, height);
      const tiltShift = (px - 0.5) * 0.24;
      const squashShift = (py - 0.5) * 0.16;
      const cx = width * 0.5 + (px - 0.5) * 26;
      const cy = height * 0.52 + (py - 0.5) * 22;

      const rxMain = Math.min(width * 0.43, minDim * 0.54);
      const ryMain = rxMain * (0.31 + Math.abs(squashShift) * 0.38);

      // Center cosmic nebula wash
      const coreGlow = ctx.createRadialGradient(cx, cy, 6, cx, cy, rxMain * 0.72);
      coreGlow.addColorStop(0, `rgba(${ACCENT_RGB}, 0.22)`);
      coreGlow.addColorStop(0.42, `rgba(${ACCENT_RGB}, 0.08)`);
      coreGlow.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, rxMain * 0.72, 0, Math.PI * 2);
      ctx.fill();

      const orbits = [
        {
          rot: -0.26 + tiltShift + scrollP * 0.18 + Math.sin(t * 0.32) * 0.04,
          rx: rxMain,
          ry: ryMain,
          opacity: 0.46,
          lineWidth: 1.5,
          nodeSpeed: 0.52,
          phase: 0.2,
          satellites: 2,
        },
        {
          rot: 0.26 - tiltShift * 0.85 - scrollP * 0.14 + Math.cos(t * 0.28) * 0.04,
          rx: rxMain,
          ry: ryMain,
          opacity: 0.34,
          lineWidth: 1.3,
          nodeSpeed: -0.44,
          phase: 2.3,
          satellites: 2,
        },
        {
          rot: tiltShift * 0.45 + Math.sin(t * 0.18) * 0.05,
          rx: rxMain * 1.18,
          ry: ryMain * 1.52,
          opacity: 0.18,
          lineWidth: 1,
          nodeSpeed: 0.28,
          phase: 4.1,
          satellites: 1,
        },
      ];

      for (let o = 0; o < orbits.length; o++) {
        const orb = orbits[o];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.rot);

        // Orbit ellipse ring
        ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${orb.opacity})`;
        ctx.lineWidth = orb.lineWidth;
        ctx.beginPath();
        ctx.ellipse(0, 0, orb.rx, orb.ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting glowing spheres + subtle wake arc
        for (let s = 0; s < orb.satellites; s++) {
          const theta = t * orb.nodeSpeed + orb.phase + s * Math.PI;
          const wakeSpan = 0.48 * Math.sign(orb.nodeSpeed || 1);

          // Glowing wake along ellipse
          ctx.strokeStyle = `rgba(${ACCENT_BRIGHT_RGB}, 0.55)`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            orb.rx,
            orb.ry,
            0,
            theta - wakeSpan,
            theta,
            orb.nodeSpeed < 0
          );
          ctx.stroke();

          const sx = Math.cos(theta) * orb.rx;
          const sy = Math.sin(theta) * orb.ry;

          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 16);
          sg.addColorStop(0, `rgba(${WHITE_RGB}, 0.95)`);
          sg.addColorStop(0.35, `rgba(${ACCENT_RGB}, 0.55)`);
          sg.addColorStop(1, "rgba(198, 242, 157, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 16, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgb(${ACCENT_BRIGHT_RGB})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Interactive constellation motes attracted softly toward cursor field
      const mx = px * width;
      const my = py * height;
      for (const pt of particles) {
        const orb = orbits[pt.orbit];
        const a = t * pt.speed * 0.5 + pt.seed;
        const cosR = Math.cos(orb.rot);
        const sinR = Math.sin(orb.rot);
        const lx = Math.cos(a) * orb.rx * pt.radiusScale;
        const ly = Math.sin(a) * orb.ry * pt.radiusScale;
        let wx = cx + lx * cosR - ly * sinR;
        let wy = cy + lx * sinR + ly * cosR;

        if (pointer.engaged) {
          const dx = mx - wx;
          const dy = my - wy;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 1) {
            const pull = ((180 - dist) / 180) * 24;
            wx += (dx / dist) * pull;
            wy += (dy / dist) * pull;
          }
        }

        ctx.fillStyle = `rgba(${ACCENT_RGB}, ${pt.alpha})`;
        ctx.beginPath();
        ctx.arc(wx, wy, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Triple-layered nucleus at the orbital center (matching Image 6)
      const nucR = minDim * 0.068;
      ctx.fillStyle = `rgba(${ACCENT_RGB}, 0.14)`;
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.65)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.28)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, nucR * 1.48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgb(${WHITE_RGB})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawStageTransform = (
      t: number,
      alpha: number,
      px: number,
      py: number,
      scrollP: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      const leftX = width * 0.06;
      const rightX = width * 0.94;
      const spanX = rightX - leftX;
      const baseY = height * 0.80;
      const peakY = height * 0.22;
      const drop = baseY - peakY;
      const cursorX = px * width;
      const cursorY = py * height;

      // Subtle architectural grid horizon behind the growth curve
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.07)`;
      ctx.lineWidth = 1;
      for (let r = 0; r < 5; r++) {
        const gy = peakY + (drop * r) / 4;
        ctx.beginPath();
        ctx.moveTo(leftX, gy);
        ctx.lineTo(rightX, gy);
        ctx.stroke();
      }

      // Helper evaluating the signature smooth exponential momentum curve
      const evalCurveY = (u: number, harmonicPhase: number, amp = 1) => {
        // S-curve + compound exponential climb matching Image 7
        const sCurve = 1 / (1 + Math.exp(-(u * 6.4 - 3.0)));
        const expBoost = Math.pow(u, 1.45) * 0.28 + sCurve * 0.72;
        const ripple =
          Math.sin(u * 5.2 - t * 1.2 + harmonicPhase) * height * 0.012 * amp;

        let y = baseY - expBoost * drop + ripple;

        // Interactive magnetic elevation warp near pointer
        if (pointer.engaged) {
          const xAtU = leftX + u * spanX;
          const dx = xAtU - cursorX;
          const influence = Math.exp(-(dx * dx) / (width * width * 0.032));
          const dyLift = (cursorY - y) * 0.26 * influence;
          y += dyLift;
        }

        // Scroll gentle elevation breath
        y -= Math.sin(scrollP * Math.PI) * 10;
        return y;
      };

      const steps = 90;

      // Draw background harmonic echo curves
      for (let h = 2; h >= 1; h--) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = leftX + u * spanX;
          const y = evalCurveY(u, h * 1.15, 1 + h * 0.35) + h * 26;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${h === 1 ? 0.22 : 0.11})`;
        ctx.lineWidth = h === 1 ? 1.4 : 1;
        ctx.stroke();
      }

      // Primary glowing aurora gradient under the ascending trajectory
      ctx.beginPath();
      ctx.moveTo(leftX, height * 0.92);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = leftX + u * spanX;
        const y = evalCurveY(u, 0, 1);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(rightX, height * 0.92);
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, peakY, 0, height * 0.92);
      areaGrad.addColorStop(0, `rgba(${ACCENT_RGB}, 0.26)`);
      areaGrad.addColorStop(0.55, `rgba(${ACCENT_RGB}, 0.08)`);
      areaGrad.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Primary luminous trajectory stroke (with soft glow pass)
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = leftX + u * spanX;
        const y = evalCurveY(u, 0, 1);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.26)`;
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ACCENT_BRIGHT_RGB}, 0.9)`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Traveling momentum packets sliding effortlessly from left to right along curve
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const travelU = ((t * 0.18 + pIdx * 0.25) % 1 + 1) % 1;
        const tx = leftX + travelU * spanX;
        const ty = evalCurveY(travelU, 0, 1);
        const fade = Math.sin(travelU * Math.PI);

        const pg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 12);
        pg.addColorStop(0, `rgba(${WHITE_RGB}, ${0.8 * fade})`);
        pg.addColorStop(0.5, `rgba(${ACCENT_RGB}, ${0.4 * fade})`);
        pg.addColorStop(1, "rgba(198, 242, 157, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(tx, ty, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive pointer intercept tracer sliding smoothly along the growth trajectory
      if (pointer.engaged) {
        const pointerU = Math.max(0.02, Math.min(0.98, (cursorX - leftX) / spanX));
        const ix = leftX + pointerU * spanX;
        const iy = evalCurveY(pointerU, 0, 1);

        ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.24)`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ix, height * 0.88);
        ctx.lineTo(ix, peakY * 0.82);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.65)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ix, iy, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgb(${WHITE_RGB})`;
        ctx.beginPath();
        ctx.arc(ix, iy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous Apex Zenith Node at upper-right tip (matching Image 7)
      const apexY = evalCurveY(1, 0, 1);
      const pulse = 1 + Math.sin(t * 2.5) * 0.16;
      const apexGlow = ctx.createRadialGradient(rightX, apexY, 0, rightX, apexY, 28 * pulse);
      apexGlow.addColorStop(0, `rgba(${WHITE_RGB}, 0.95)`);
      apexGlow.addColorStop(0.32, `rgba(${ACCENT_RGB}, 0.55)`);
      apexGlow.addColorStop(1, "rgba(198, 242, 157, 0)");
      ctx.fillStyle = apexGlow;
      ctx.beginPath();
      ctx.arc(rightX, apexY, 28 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgb(${ACCENT_BRIGHT_RGB})`;
      ctx.beginPath();
      ctx.arc(rightX, apexY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    let prevNow = performance.now();

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (!visible || width === 0 || height === 0) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;
      const t = prefersReduced ? 0 : now * 0.001;

      // Gentle ambient figure-8 drift when cursor has not moved recently
      if (!pointer.engaged || now - pointer.lastMoveAt > 4200) {
        pointer.targetNx = 0.5 + Math.sin(t * 0.42) * 0.12;
        pointer.targetNy = 0.5 + Math.cos(t * 0.34) * 0.09;
      }

      const damp = Math.min(1, dt * 6.5);
      pointer.nx += (pointer.targetNx - pointer.nx) * damp;
      pointer.ny += (pointer.targetNy - pointer.ny) * damp;

      // Smoothly crossfade stage weights so transitions between THINK / CREATIVE / TRANSFORM feel seamless
      const wDamp = prefersReduced ? 1 : Math.min(1, dt * 4.8);
      for (let i = 0; i < 3; i++) {
        const target = activeStageRef.current === i ? 1 : 0;
        weights[i] += (target - weights[i]) * wDamp;
      }

      ctx.clearRect(0, 0, width, height);

      const scrollP = progressRef.current || 0;
      if (weights[0] > 0.004) {
        drawStageThink(t, weights[0], pointer.nx, pointer.ny, scrollP);
      }
      if (weights[1] > 0.004) {
        drawStageCreative(t, weights[1], pointer.nx, pointer.ny, scrollP);
      }
      if (weights[2] > 0.004) {
        drawStageTransform(t, weights[2], pointer.nx, pointer.ny, scrollP);
      }

      // Render interactive click sonar ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.age += dt;
        const p = rp.age / rp.life;
        if (p >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const eased = 1 - Math.pow(1 - p, 3);
        const radius = eased * rp.maxRadius;
        ctx.save();
        ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${(1 - p) * 0.48})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [progressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    />
  );
}
