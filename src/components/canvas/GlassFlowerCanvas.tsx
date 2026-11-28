"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface GlassFlowerCanvasProps {
  progressRef: React.MutableRefObject<number>;
  revealRef?: React.MutableRefObject<number>;
}

const CRYSTAL_VERT = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Seed disk crater center matching /images/glass-flower.webp (1280x1180)
    vec2 center = vec2(0.453, 0.620);
    vec2 delta = uv - center;
    float dist = length(delta);

    // Lock the base of the stem flush to the bottom edge so it never detaches
    float stemPin = smoothstep(0.0, 0.16, uv.y);

    // Subtle 3D relief along the seed crown + cupped petals
    float dome = exp(-dist * dist * 8.0) * 0.32 * stemPin;
    float petalLift = smoothstep(0.10, 0.42, dist) * 0.08 * sin(uTime * 0.85 + dist * 6.0) * stemPin;
    pos.z += dome + petalLift;

    // Organic outer-petal bloom expansion across scroll 01..05 + gentle living breath
    float angle = atan(delta.y, delta.x + 1e-5);
    float breath = 0.004 * sin(uTime * 1.1 + angle * 5.0);
    float expand = (uReveal * 0.010 + uProgress * 0.022 + breath) * smoothstep(0.08, 0.36, dist) * stemPin;
    pos.xy += delta * expand * 1.25;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CRYSTAL_FRAG = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uProgress;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    vec3 tex = texture2D(uMap, vUv).rgb;
    float lum = max(tex.r, max(tex.g, tex.b));

    // Lock background strictly to pure #000000 while keeping every glass edge clean
    float matte = smoothstep(0.014, 0.046, lum);

    // Rim-first dim-to-luminous crystal emergence matching reference video intro
    float rev = clamp(uReveal, 0.0, 1.0);
    float lo = mix(0.62, 0.0, rev);
    float hi = mix(1.04, 0.52, rev);
    float rimGate = smoothstep(lo, hi, lum + 0.22 * rev);
    float exposure = mix(0.26, 1.06, smoothstep(0.0, 1.0, rev));

    vec3 col = tex * exposure * mix(0.42, 1.04, rimGate);

    // Traveling studio light sweep glancing across bright crystal glass facets
    float waveCoord = vUv.x * 0.72 + vUv.y * 0.58;
    float sweep = exp(-pow(sin(waveCoord * 2.9 - uTime * 0.36 - uProgress * 2.6), 2.0) * 9.5);
    float specMask = smoothstep(0.24, 0.84, lum);
    col += tex * sweep * 0.18 * specMask * rev;

    gl_FragColor = vec4(col * matte, 1.0);
  }
`;

/**
 * Renders the exact crystal-clear liquid-glass gerbera daisy from the reference video
 * using a subdivided Three.js shader mesh for rim-first illumination, subtle 3D depth relief,
 * scroll-driven petal breathing, and smooth pointer parallax over pure #000000 black.
 */
export default function GlassFlowerCanvas({ progressRef, revealRef }: GlassFlowerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      20
    );
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const flowerTex = loader.load("/images/glass-flower.webp");
    // Preserve exact pre-graded sRGB tones from the cleaned reference frame without double gamma
    flowerTex.colorSpace = THREE.NoColorSpace;
    flowerTex.minFilter = THREE.LinearFilter;
    flowerTex.magFilter = THREE.LinearFilter;
    flowerTex.generateMipmaps = false;

    const TEX_ASPECT = 1280 / 1180;
    const geometry = new THREE.PlaneGeometry(1, 1 / TEX_ASPECT, 72, 72);
    const material = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERT,
      fragmentShader: CRYSTAL_FRAG,
      uniforms: {
        uMap: { value: flowerTex },
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uReveal: { value: revealRef ? 0.18 : 1.0 },
      },
      transparent: false,
    });

    const flowerMesh = new THREE.Mesh(geometry, material);
    const flowerPivot = new THREE.Group();
    flowerPivot.add(flowerMesh);
    scene.add(flowerPivot);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let baseY = 0;
    let baseScale = 1;

    const updateLayout = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      const viewW = viewH * camera.aspect;

      // Keep flower crown comfortably clear of top header and centered between side panels
      const planeHBase = 1 / TEX_ASPECT;
      const targetH =
        w < 768
          ? Math.min(viewH * 0.62, (viewW * 1.12) / TEX_ASPECT)
          : Math.min(viewH * 0.85, (viewW * 0.66) / TEX_ASPECT);

      baseScale = targetH / planeHBase;
      flowerPivot.scale.setScalar(baseScale);

      // Anchor bottom stem edge cleanly flush below bottom of viewport on desktop,
      // and lifted nicely into the open upper-center window on mobile above the drawer
      baseY = w < 768 ? viewH * 0.10 : -(viewH - targetH) * 0.5 - 0.025;
      flowerPivot.position.y = baseY;
    };

    updateLayout();
    window.addEventListener("resize", updateLayout);

    const clock = new THREE.Clock();
    let smoothedProgress = 0;
    let smoothedReveal = revealRef ? 0.18 : 1.0;
    let rafId = 0;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const targetP = Math.max(0, Math.min(1, progressRef.current));
      const targetR = revealRef ? Math.max(0.14, Math.min(1, revealRef.current)) : 1.0;

      const damp = 1 - Math.exp(-dt * 5.0);
      smoothedProgress += (targetP - smoothedProgress) * damp;
      smoothedReveal += (targetR - smoothedReveal) * damp;

      const ptrDamp = 1 - Math.exp(-dt * 3.2);
      pointer.x += (pointer.tx - pointer.x) * ptrDamp;
      pointer.y += (pointer.ty - pointer.y) * ptrDamp;

      material.uniforms.uTime.value = t;
      material.uniforms.uProgress.value = smoothedProgress;
      material.uniforms.uReveal.value = smoothedReveal;

      // Subtle living 3D camera sway + scroll zoom keeping bottom stem anchored
      const zoom = 1.0 + smoothedProgress * 0.045 + Math.sin(t * 0.55) * 0.004;
      flowerPivot.scale.setScalar(baseScale * zoom);
      flowerPivot.position.y = baseY + smoothedProgress * 0.015;

      flowerPivot.rotation.y = pointer.x * 0.055 + Math.sin(smoothedProgress * Math.PI) * 0.045;
      flowerPivot.rotation.x = pointer.y * 0.035 - smoothedProgress * 0.03;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", updateLayout);
      geometry.dispose();
      material.dispose();
      flowerTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef, revealRef]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full pointer-events-none bg-black"
      aria-hidden="true"
    />
  );
}
