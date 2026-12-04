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

interface AmbientMote {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  depth: number;
  phase: number;
  bokeh: boolean;
}

interface OrbitMote {
  seed: number;
  orbit: number;
  speed: number;
  radiusScale: number;
  size: number;
  alpha: number;
}

const ACCENT = "198, 242, 157";
const MINT = "126, 226, 184";
const BRIGHT = "229, 251, 208";
const WHITE = "255, 255, 255";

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

    // Rich depth-layered ambient particles + subtle blurred bokeh shared across all stages
    const ambientMotes: AmbientMote[] = Array.from({ length: 68 }, (_, i) => {
      const bokeh = i % 7 === 0;
      return {
        nx: ((i * 0.6180339887) % 1 + 1) % 1,
        ny: ((i * 0.3819660113 + 0.17) % 1 + 1) % 1,
        vx: (Math.sin(i * 1.9) * 0.008) / (bokeh ? 1.8 : 1),
        vy: (Math.cos(i * 2.3) * 0.006 - 0.003) / (bokeh ? 1.8 : 1),
        size: bokeh ? 6 + (i % 4) * 4.5 : 1 + (i % 3) * 0.75,
        alpha: bokeh ? 0.045 + (i % 3) * 0.02 : 0.16 + (i % 5) * 0.07,
        depth: 0.4 + (i % 5) * 0.25,
        phase: i * 1.13,
        bokeh,
      };
    });

    // Orbital stardust motes for Creative stage
    const orbitMotes: OrbitMote[] = Array.from({ length: 56 }, (_, i) => ({
      seed: i * 1.6180339,
      orbit: i % 4,
      speed: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 7) * 0.042),
      radiusScale: 0.74 + (i % 6) * 0.09,
      size: 1.0 + (i % 4) * 0.55,
      alpha: 0.22 + (i % 5) * 0.1,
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
        life: 1.25,
        maxRadius: Math.min(width, height) * 0.34,
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    const drawAmbientLayer = (t: number, dt: number, px: number, py: number) => {
      // Subtle architectural micro-dot matrix + coordinate frame
      const gridStep = Math.max(58, Math.min(84, width * 0.055));
      ctx.fillStyle = `rgba(${ACCENT}, 0.065)`;
      for (let gx = (width % gridStep) * 0.5; gx < width; gx += gridStep) {
        for (let gy = (height % gridStep) * 0.5; gy < height; gy += gridStep) {
          ctx.fillRect(gx - 0.5, gy - 0.5, 1.2, 1.2);
        }
      }

      const mx = px * width;
      const my = py * height;

      for (const m of ambientMotes) {
        if (!prefersReduced) {
          m.nx = (m.nx + m.vx * dt + 1) % 1;
          m.ny = (m.ny + m.vy * dt + 1) % 1;
        }
        let x = m.nx * width + (px - 0.5) * 32 * m.depth;
        let y = m.ny * height + (py - 0.5) * 24 * m.depth;

        // Soft pointer repulsion/swirl around cursor
        if (pointer.engaged && !m.bokeh) {
          const dx = x - mx;
          const dy = y - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const push = ((140 - dist) / 140) * 18;
            x += (dx / dist) * push;
            y += (dy / dist) * push;
          }
        }

        const twinkle = 0.72 + Math.sin(t * 1.4 + m.phase) * 0.28;
        if (m.bokeh) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, m.size);
          g.addColorStop(0, `rgba(${ACCENT}, ${m.alpha * twinkle})`);
          g.addColorStop(1, "rgba(4, 29, 26, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, m.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${MINT}, ${m.alpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(x, y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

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
      const offsetX = (px - 0.5) * Math.min(width * 0.08, 68);
      const offsetY = (py - 0.5) * Math.min(height * 0.08, 54);
      const cx = width * 0.5 + offsetX * 0.35;
      const cy = height * 0.52 + offsetY * 0.35;

      const rMax = minDim * 0.44;
      const rOuter = minDim * (0.37 + Math.sin(t * 0.55) * 0.006);
      const rMid = rOuter * 0.68;
      const rInner = rOuter * 0.41;
      const rCore = rOuter * 0.19;

      // Deep ambient sonar aura
      const glow = ctx.createRadialGradient(cx, cy, rCore * 0.2, cx, cy, rMax * 1.15);
      glow.addColorStop(0, `rgba(${ACCENT}, 0.16)`);
      glow.addColorStop(0.5, `rgba(${ACCENT}, 0.05)`);
      glow.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, rMax * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Primary & echo radar sweep wedges
      const sweepAngle = t * 0.58 + scrollP * Math.PI * 1.5;
      const coneGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rMax);
      coneGrad.addColorStop(0, `rgba(${ACCENT}, 0.20)`);
      coneGrad.addColorStop(0.65, `rgba(${ACCENT}, 0.07)`);
      coneGrad.addColorStop(1, `rgba(${ACCENT}, 0.01)`);
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rMax, sweepAngle - 0.72, sweepAngle);
      ctx.closePath();
      ctx.fill();

      // Sweep leading ray
      ctx.strokeStyle = `rgba(${BRIGHT}, 0.5)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * rMax, cy + Math.sin(sweepAngle) * rMax);
      ctx.stroke();

      // Full-viewport precision crosshairs & diagonal calibration axes
      ctx.strokeStyle = `rgba(${ACCENT}, 0.13)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ACCENT}, 0.06)`;
      ctx.setLineDash([4, 10]);
      ctx.beginPath();
      ctx.moveTo(cx - rMax * 1.1, cy - rMax * 1.1);
      ctx.lineTo(cx + rMax * 1.1, cy + rMax * 1.1);
      ctx.moveTo(cx + rMax * 1.1, cy - rMax * 1.1);
      ctx.lineTo(cx - rMax * 1.1, cy + rMax * 1.1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating outer compass scale with 72 precision ticks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.07);
      ctx.strokeStyle = `rgba(${ACCENT}, 0.18)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, rMax, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const major = i % 6 === 0;
        const mid = i % 3 === 0;
        const r1 = rMax * (major ? 0.945 : mid ? 0.965 : 0.98);
        const r2 = rMax * (major ? 1.03 : 1.01);
        ctx.strokeStyle = `rgba(${ACCENT}, ${major ? 0.42 : mid ? 0.22 : 0.11})`;
        ctx.lineWidth = major ? 1.3 : 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Counter-rotating dashed sonar ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.12);
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = `rgba(${ACCENT}, 0.34)`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Solid middle & inner targeting rings (parallax-coupled to pointer)
      ctx.strokeStyle = `rgba(${ACCENT}, 0.42)`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(cx, cy, rMid, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ACCENT}, 0.25)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + offsetX * 0.28, cy + offsetY * 0.28, rInner, 0, Math.PI * 2);
      ctx.stroke();

      // Inner segmented rotating reticle arcs
      ctx.save();
      ctx.translate(cx + offsetX * 0.4, cy + offsetY * 0.4);
      ctx.rotate(t * 0.32);
      ctx.strokeStyle = `rgba(${BRIGHT}, 0.48)`;
      ctx.lineWidth = 1.6;
      for (let q = 0; q < 4; q++) {
        const startA = q * (Math.PI / 2) + 0.18;
        ctx.beginPath();
        ctx.arc(0, 0, rCore, startA, startA + 0.85);
        ctx.stroke();
      }
      ctx.restore();

      // Interactive pointer target lock & sonar ping illumination
      const mx = px * width;
      const my = py * height;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      if (pointer.engaged && dist > 18) {
        const bearing = Math.atan2(dy, dx);
        const lockR = Math.min(dist, rMax * 1.15);
        const lx = cx + Math.cos(bearing) * lockR;
        const ly = cy + Math.sin(bearing) * lockR;

        ctx.strokeStyle = `rgba(${BRIGHT}, 0.26)`;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(${ACCENT}, 0.55)`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(mx, my, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mx, my, 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Orbiting sonar contacts that brighten as the scanner beam passes them
      const contacts = [
        { r: rMid, angle: t * 0.36 - 0.65, size: 4.5 },
        { r: rOuter, angle: -t * 0.22 + 2.1, size: 3.8 },
        { r: rInner, angle: t * 0.52 + 3.9, size: 3.2 },
        { r: rMax * 0.88, angle: -t * 0.15 + 0.4, size: 3.4 },
      ];
      for (const b of contacts) {
        const bx = cx + Math.cos(b.angle) * b.r;
        const by = cy + Math.sin(b.angle) * b.r;
        const angleDiff = Math.abs(Math.atan2(Math.sin(b.angle - sweepAngle), Math.cos(b.angle - sweepAngle)));
        const pingBoost = angleDiff < 0.65 ? (1 - angleDiff / 0.65) * 0.55 : 0;

        const bg = ctx.createRadialGradient(bx, by, 0, bx, by, 16 + pingBoost * 14);
        bg.addColorStop(0, `rgba(${BRIGHT}, ${0.85 + pingBoost * 0.15})`);
        bg.addColorStop(0.45, `rgba(${ACCENT}, ${0.35 + pingBoost * 0.3})`);
        bg.addColorStop(1, "rgba(198, 242, 157, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 16 + pingBoost * 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgb(${BRIGHT})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.size, 0, Math.PI * 2);
        ctx.fill();
      }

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
      const tiltShift = (px - 0.5) * 0.28;
      const squashShift = (py - 0.5) * 0.18;
      const cx = width * 0.5 + (px - 0.5) * 28;
      const cy = height * 0.52 + (py - 0.5) * 24;

      const rxMain = Math.min(width * 0.45, minDim * 0.58);
      const ryMain = rxMain * (0.31 + Math.abs(squashShift) * 0.42);

      // Luminous creative core nebula
      const coreGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, rxMain * 0.78);
      coreGlow.addColorStop(0, `rgba(${ACCENT}, 0.20)`);
      coreGlow.addColorStop(0.45, `rgba(${ACCENT}, 0.07)`);
      coreGlow.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, rxMain * 0.78, 0, Math.PI * 2);
      ctx.fill();

      const orbits = [
        {
          rot: -0.28 + tiltShift + scrollP * 0.18 + Math.sin(t * 0.3) * 0.04,
          rx: rxMain,
          ry: ryMain,
          opacity: 0.48,
          lineWidth: 1.5,
          nodeSpeed: 0.52,
          phase: 0.2,
          satellites: 2,
          dashed: false,
        },
        {
          rot: 0.28 - tiltShift * 0.85 - scrollP * 0.14 + Math.cos(t * 0.26) * 0.04,
          rx: rxMain,
          ry: ryMain,
          opacity: 0.36,
          lineWidth: 1.3,
          nodeSpeed: -0.44,
          phase: 2.3,
          satellites: 2,
          dashed: false,
        },
        {
          rot: tiltShift * 0.48 + Math.sin(t * 0.18) * 0.05,
          rx: rxMain * 1.16,
          ry: ryMain * 1.54,
          opacity: 0.22,
          lineWidth: 1.0,
          nodeSpeed: 0.28,
          phase: 4.1,
          satellites: 2,
          dashed: true,
        },
        {
          rot: 1.05 + tiltShift * 0.6 - Math.sin(t * 0.22) * 0.04,
          rx: rxMain * 0.82,
          ry: ryMain * 0.72,
          opacity: 0.20,
          lineWidth: 1.0,
          nodeSpeed: -0.35,
          phase: 1.1,
          satellites: 1,
          dashed: false,
        },
      ];

      for (const orb of orbits) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.rot);

        if (orb.dashed) ctx.setLineDash([4, 7]);
        ctx.strokeStyle = `rgba(${ACCENT}, ${orb.opacity})`;
        ctx.lineWidth = orb.lineWidth;
        ctx.beginPath();
        ctx.ellipse(0, 0, orb.rx, orb.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let s = 0; s < orb.satellites; s++) {
          const theta = t * orb.nodeSpeed + orb.phase + s * Math.PI;
          const wakeSpan = 0.56 * Math.sign(orb.nodeSpeed || 1);

          ctx.strokeStyle = `rgba(${BRIGHT}, 0.58)`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, orb.rx, orb.ry, 0, theta - wakeSpan, theta, orb.nodeSpeed < 0);
          ctx.stroke();

          const sx = Math.cos(theta) * orb.rx;
          const sy = Math.sin(theta) * orb.ry;

          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 18);
          sg.addColorStop(0, `rgba(${WHITE}, 0.95)`);
          sg.addColorStop(0.35, `rgba(${ACCENT}, 0.55)`);
          sg.addColorStop(1, "rgba(198, 242, 157, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgb(${BRIGHT})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Interactive constellation stardust motes + proximity filaments toward pointer
      const mx = px * width;
      const my = py * height;
      for (const pt of orbitMotes) {
        const orb = orbits[pt.orbit];
        const a = t * pt.speed * 0.55 + pt.seed;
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
          if (dist < 190 && dist > 1) {
            const pull = ((190 - dist) / 190) * 28;
            wx += (dx / dist) * pull;
            wy += (dy / dist) * pull;

            if (dist < 120) {
              ctx.strokeStyle = `rgba(${ACCENT}, ${(1 - dist / 120) * 0.24})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.lineTo(mx, my);
              ctx.stroke();
            }
          }
        }

        ctx.fillStyle = `rgba(${ACCENT}, ${pt.alpha})`;
        ctx.beginPath();
        ctx.arc(wx, wy, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Multi-layered glowing orbital nucleus
      const nucR = minDim * 0.072;
      ctx.fillStyle = `rgba(${ACCENT}, 0.14)`;
      ctx.strokeStyle = `rgba(${ACCENT}, 0.65)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.4);
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = `rgba(${BRIGHT}, 0.42)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, nucR * 1.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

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

      const leftX = width * 0.05;
      const rightX = width * 0.95;
      const spanX = rightX - leftX;
      const baseY = height * 0.83;
      const peakY = height * 0.19;
      const drop = baseY - peakY;
      const cursorX = px * width;
      const cursorY = py * height;

      // Detailed telemetry chart grid (horizontal elevation + vertical milestone ticks)
      ctx.strokeStyle = `rgba(${ACCENT}, 0.065)`;
      ctx.lineWidth = 1;
      for (let r = 0; r <= 5; r++) {
        const gy = peakY + (drop * r) / 5;
        ctx.beginPath();
        ctx.moveTo(leftX, gy);
        ctx.lineTo(rightX, gy);
        ctx.stroke();
      }
      for (let c = 0; c <= 8; c++) {
        const gx = leftX + (spanX * c) / 8;
        ctx.strokeStyle = `rgba(${ACCENT}, ${c % 2 === 0 ? 0.055 : 0.025})`;
        ctx.beginPath();
        ctx.moveTo(gx, peakY);
        ctx.lineTo(gx, baseY);
        ctx.stroke();
      }

      const evalCurveY = (u: number, harmonicPhase: number, amp = 1) => {
        const sCurve = 1 / (1 + Math.exp(-(u * 6.4 - 3.0)));
        const expBoost = Math.pow(u, 1.45) * 0.28 + sCurve * 0.72;
        const ripple =
          Math.sin(u * 5.2 - t * 1.25 + harmonicPhase) * height * 0.011 * amp;
        let y = baseY - expBoost * drop + ripple;

        if (pointer.engaged) {
          const xAtU = leftX + u * spanX;
          const dx = xAtU - cursorX;
          const influence = Math.exp(-(dx * dx) / (width * width * 0.03));
          y += (cursorY - y) * 0.26 * influence;
        }
        y -= Math.sin(scrollP * Math.PI) * 10;
        return y;
      };

      const steps = 96;

      // Secondary harmonic trajectory curves
      for (let h = 3; h >= 1; h--) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = leftX + u * spanX;
          const y = evalCurveY(u, h * 1.05, 1 + h * 0.32) + h * 22;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${ACCENT}, ${h === 1 ? 0.24 : h === 2 ? 0.13 : 0.07})`;
        ctx.lineWidth = h === 1 ? 1.4 : 1;
        ctx.stroke();
      }

      // Rich layered aurora fill under the main trajectory
      ctx.beginPath();
      ctx.moveTo(leftX, height * 0.94);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        ctx.lineTo(leftX + u * spanX, evalCurveY(u, 0, 1));
      }
      ctx.lineTo(rightX, height * 0.94);
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, peakY, 0, height * 0.94);
      areaGrad.addColorStop(0, `rgba(${ACCENT}, 0.25)`);
      areaGrad.addColorStop(0.5, `rgba(${ACCENT}, 0.08)`);
      areaGrad.addColorStop(1, "rgba(4, 29, 26, 0)");
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Primary glowing spline stroke
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = leftX + u * spanX;
        const y = evalCurveY(u, 0, 1);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${ACCENT}, 0.28)`;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.strokeStyle = `rgba(${BRIGHT}, 0.92)`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Vertical milestone stems & pulsing waypoint nodes along the curve
      for (let m = 1; m <= 7; m++) {
        const mu = m / 8;
        const mxNode = leftX + mu * spanX;
        const myNode = evalCurveY(mu, 0, 1);

        ctx.strokeStyle = `rgba(${ACCENT}, 0.12)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mxNode, myNode);
        ctx.lineTo(mxNode, baseY);
        ctx.stroke();

        ctx.fillStyle = `rgba(${ACCENT}, 0.55)`;
        ctx.beginPath();
        ctx.arc(mxNode, myNode, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Traveling momentum energy packets along the curve
      for (let pIdx = 0; pIdx < 5; pIdx++) {
        const travelU = ((t * 0.2 + pIdx * 0.2) % 1 + 1) % 1;
        const tx = leftX + travelU * spanX;
        const ty = evalCurveY(travelU, 0, 1);
        const fade = Math.sin(travelU * Math.PI);

        const pg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 14);
        pg.addColorStop(0, `rgba(${WHITE}, ${0.85 * fade})`);
        pg.addColorStop(0.5, `rgba(${ACCENT}, ${0.42 * fade})`);
        pg.addColorStop(1, "rgba(198, 242, 157, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(tx, ty, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive cursor intercept tracer sliding along the growth curve
      if (pointer.engaged) {
        const pointerU = Math.max(0.02, Math.min(0.98, (cursorX - leftX) / spanX));
        const ix = leftX + pointerU * spanX;
        const iy = evalCurveY(pointerU, 0, 1);

        ctx.strokeStyle = `rgba(${ACCENT}, 0.28)`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ix, baseY + 12);
        ctx.lineTo(ix, peakY * 0.78);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(${ACCENT}, 0.7)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ix, iy, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgb(${WHITE})`;
        ctx.beginPath();
        ctx.arc(ix, iy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous Apex Zenith Node
      const apexY = evalCurveY(1, 0, 1);
      const pulse = 1 + Math.sin(t * 2.5) * 0.16;
      const apexGlow = ctx.createRadialGradient(rightX, apexY, 0, rightX, apexY, 30 * pulse);
      apexGlow.addColorStop(0, `rgba(${WHITE}, 0.95)`);
      apexGlow.addColorStop(0.32, `rgba(${ACCENT}, 0.55)`);
      apexGlow.addColorStop(1, "rgba(198, 242, 157, 0)");
      ctx.fillStyle = apexGlow;
      ctx.beginPath();
      ctx.arc(rightX, apexY, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgb(${BRIGHT})`;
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

      if (!pointer.engaged || now - pointer.lastMoveAt > 4200) {
        pointer.targetNx = 0.5 + Math.sin(t * 0.42) * 0.12;
        pointer.targetNy = 0.5 + Math.cos(t * 0.34) * 0.09;
      }

      const damp = Math.min(1, dt * 6.5);
      pointer.nx += (pointer.targetNx - pointer.nx) * damp;
      pointer.ny += (pointer.targetNy - pointer.ny) * damp;

      const wDamp = prefersReduced ? 1 : Math.min(1, dt * 4.8);
      for (let i = 0; i < 3; i++) {
        const target = activeStageRef.current === i ? 1 : 0;
        weights[i] += (target - weights[i]) * wDamp;
      }

      ctx.clearRect(0, 0, width, height);

      drawAmbientLayer(t, dt, pointer.nx, pointer.ny);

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
        ctx.strokeStyle = `rgba(${ACCENT}, ${(1 - p) * 0.5})`;
        ctx.lineWidth = 1.6;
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
