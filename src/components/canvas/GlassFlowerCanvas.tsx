"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

interface GlassFlowerCanvasProps {
  progressRef: React.MutableRefObject<number>;
  revealRef?: React.MutableRefObject<number>;
}

const CRYSTAL_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// Closed-manifold liquid chrome & crystal glass shader matched to sampled cyan-emerald artwork (#032a1f -> #238c6b -> #9ae5cc)
const PETAL_FRAG = `
  uniform float uTime;
  uniform float uReveal;
  uniform float uProgress;
  uniform float uRipple;
  uniform vec3 uKeyLight;
  uniform vec3 uRimLight;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewPos);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnelRim = pow(1.0 - ndotv, 2.05);
    float edgeRazor = pow(1.0 - ndotv, 4.2);

    // Three-point crystal studio softboxes for liquid-mercury petal belly speculars
    vec3 L1 = normalize(uKeyLight - vWorldPos * 0.12);
    vec3 L2 = normalize(uRimLight);
    vec3 L3 = normalize(vec3(0.15, -0.75, 0.85));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);

    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    vec3 H3 = normalize(L3 + V);

    // Broad liquid-glass belly highlight + razor white-mint mirror highlight
    float broadSpec = pow(max(dot(N, H1), 0.0), 16.0);
    float crispSpec = pow(max(dot(N, H1), 0.0), 54.0);
    float rimSpec = pow(max(dot(N, H2), 0.0), 34.0);
    float underSpec = pow(max(dot(N, H3), 0.0), 22.0);

    // Smooth cross-sectional fluted glass striation running base-to-tip
    float radialPos = cos(vUv.x * 6.2831853);
    float flute = pow(abs(sin(radialPos * 3.14159 * 2.2)), 5.0) * 0.28 * sin(vUv.y * 3.14159);

    // Scroll + interactive click wave gliding outward from calyx to petal tips
    float rippleWave = exp(-pow((vUv.y - fract(uRipple * 0.85)) * 5.2, 2.0)) * step(0.001, uRipple) * 0.45;
    float tipGlow = smoothstep(0.12, 0.96, vUv.y);
    float baseShadow = smoothstep(0.0, 0.24, vUv.y);

    // Exact sampled glacial emerald-aqua palette
    vec3 deepObsidian = vec3(0.005, 0.042, 0.032);
    vec3 seaEmerald = vec3(0.045, 0.44, 0.33);
    vec3 aquaNeon = vec3(0.16, 0.94, 0.72);
    vec3 mintMirror = vec3(0.78, 1.0, 0.93);

    vec3 col = deepObsidian;
    col += seaEmerald * (fresnelRim * 0.78 + diff1 * 0.16 + diff2 * 0.22 + flute) * (0.4 + 0.6 * baseShadow);
    col += aquaNeon * (fresnelRim * 0.98 + edgeRazor * 1.15 + broadSpec * 0.88 + rimSpec * 0.82 + underSpec * 0.42 + rippleWave) * (0.38 + 0.62 * tipGlow);
    col += mintMirror * (edgeRazor * 0.85 + crispSpec * 1.65 + rimSpec * 0.68) * (0.45 + 0.55 * baseShadow);

    // Rim-first dim shadow emergence matching reference intro
    float rev = clamp(uReveal, 0.0, 1.0);
    float dimMask = mix(0.24, 1.08, smoothstep(0.0, 1.0, rev));
    float silhouetteBoost = mix(edgeRazor * 0.85 + fresnelRim * 0.45, 1.0, rev);
    col *= dimMask * silhouetteBoost;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Sculpted double-wall crystal tube stem & molten glass calyx shader
const STEM_FRAG = `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uKeyLight;
  uniform vec3 uRimLight;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewPos);
    vec3 L1 = normalize(uKeyLight - vWorldPos * 0.15);
    vec3 L2 = normalize(uRimLight);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.25);
    float razor = pow(1.0 - ndotv, 4.6);

    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 40.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);
    // Double-walled axial caustic highlight simulating solid glass rod total internal reflection
    float coreCaustic = pow(max(ndotv, 0.0), 5.0) * 0.24 * (0.75 + 0.25 * sin(vUv.y * 8.0 - uTime * 1.1));

    vec3 deepObsidian = vec3(0.004, 0.036, 0.028);
    vec3 seaEmerald = vec3(0.04, 0.42, 0.31);
    vec3 aquaNeon = vec3(0.16, 0.94, 0.72);
    vec3 mintMirror = vec3(0.78, 1.0, 0.93);

    vec3 col = deepObsidian;
    col += seaEmerald * (fresnel * 0.85 + coreCaustic);
    col += aquaNeon * (fresnel * 0.92 + razor * 1.1 + spec2 * 0.85);
    col += mintMirror * (spec1 * 1.35 + razor * 0.72);

    float rev = clamp(uReveal, 0.0, 1.0);
    col *= mix(0.22, 1.04, rev);

    // Softly blend extreme bottom tip of stem into #000000
    float botFade = smoothstep(-5.25, -4.45, vWorldPos.y);
    gl_FragColor = vec4(col * botFade, 1.0);
  }
`;

// Glass-and-chrome microbead shader for Fibonacci crater seed disk
const BEAD_FRAG = `
  uniform float uReveal;
  uniform vec3 uKeyLight;
  uniform vec3 uRimLight;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    vec3 L1 = normalize(uKeyLight);
    vec3 L2 = normalize(uRimLight);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 1.85);
    float diff = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 46.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 26.0);

    // Subtle dark cavity occlusion between tightly packed spiral beads
    vec3 col = vec3(0.006, 0.045, 0.035);
    col += vec3(0.05, 0.52, 0.39) * (diff * 0.65 + fresnel * 0.85);
    col += vec3(0.20, 0.95, 0.74) * (fresnel * 0.95 + spec2 * 0.9);
    col += vec3(0.84, 1.0, 0.94) * (spec1 * 1.45);

    col *= mix(0.24, 1.02, clamp(uReveal, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Builds a closed volumetric 3D crystal-glass gerbera petal manifold with rolled rounded rims,
 * a deeply cupped glossy spoon channel, and a smooth domed tip (zero paper-thin planes).
 */
function createCrystalPetalGeometry(length: number, maxWidth: number, thickness: number): THREE.BufferGeometry {
  const segU = 26;
  const segV = 30;
  const cols = segU + 1;
  const rows = segV + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / segV; // 0 = base at calyx, 1 = rounded tip

    // Sleek gerbera blade outline: narrow stem root -> swelling glassy belly -> soft hemispherical tip
    const baseNeck = Math.pow(Math.sin(Math.min(v / 0.68, 1.0) * Math.PI * 0.5), 0.72);
    const tipCap = v > 0.74 ? Math.sqrt(Math.max(0.0004, 1.0 - Math.pow((v - 0.74) / 0.26, 2.0))) : 1.0;
    const widthProfile = Math.max(0.018, (0.24 + 0.76 * baseNeck) * tipCap);
    const halfW = maxWidth * 0.5 * widthProfile;

    // Thicker base glass melting gracefully toward the tip
    const tProfile = Math.sin(Math.pow(v, 0.6) * Math.PI) * 0.75 + 0.25 * (1.0 - v);
    const halfT = Math.max(0.008, thickness * 0.5 * Math.max(0.18, tProfile) * tipCap);

    // Graceful outward upward-cupped sweep (curved gently upward toward bloom bowl)
    const archY = v * length;
    const scoopZ = -Math.sin(v * Math.PI) * (length * 0.10) + Math.pow(v, 2.15) * (length * 0.14);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const phi = uFrac * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const x = cosP * halfW;
      // Cup cross-section upward (-Z in local petal space tilts upward around +X hinge)
      const crossCup = -Math.pow(cosP, 2.0) * (maxWidth * 0.20) * widthProfile * Math.sin(v * Math.PI);
      // Slight central glass rib depression along top center groove
      const midChannel = sinP < 0 ? 0.012 * Math.exp(-cosP * cosP * 5.0) * Math.sin(v * Math.PI) : 0.0;
      const z = scoopZ + crossCup + midChannel - sinP * halfT;

      positions.push(x, archY, z);
      uvs.push(uFrac, v);
    }
  }

  for (let iy = 0; iy < segV; iy++) {
    for (let ix = 0; ix < segU; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a molten, 12-flute sculpted blown-glass calyx receptacle cup bridging stem to seed bowl.
 */
function createSculptedGlassCalyxGeometry(): THREE.BufferGeometry {
  const segU = 56;
  const segV = 22;
  const cols = segU + 1;
  const rows = segV + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / segV;
    const y = -0.62 + v * 0.66;
    // Narrow neck matching hollow stem -> flared ruffled receptacle under seed bowl
    const baseR = 0.112 + Math.pow(v, 1.85) * 0.78;
    const fluteAmp = Math.sin(v * Math.PI) * 0.068 * Math.pow(v, 0.7);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const theta = uFrac * Math.PI * 2;
      const flute = Math.sin(theta * 12.0 + v * 1.4) * fluteAmp;
      const r = baseR + flute;

      positions.push(Math.cos(theta) * r, y, -Math.sin(theta) * r);
      uvs.push(uFrac, v);
    }
  }

  for (let iy = 0; iy < segV; iy++) {
    for (let ix = 0; ix < segU; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * True real-time interactive 3D Crystal-Glass Gerbera Daisy built with volumetric spoon petals,
 * a cratered Fibonacci microbead seed disk, molten fluted calyx, bare dual-wall S-stem, and UnrealBloom.
 */
export default function GlassFlowerCanvas({ progressRef, revealRef }: GlassFlowerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0.12, 9.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    // Post-processing UnrealBloom matching soft glowing emerald-aqua halos on crystal highlights
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(container.clientWidth, container.clientHeight);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.56, // clean glowing emerald aura strength
      0.54, // smooth radial spread
      0.52  // strictly keeps deep obsidian glass & black background clean
    );
    composer.addPass(bloomPass);

    const sharedUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uReveal: { value: revealRef ? 0.16 : 1.0 },
      uRipple: { value: 0 },
      uKeyLight: { value: new THREE.Vector3(2.8, 5.2, 4.4) },
      uRimLight: { value: new THREE.Vector3(-4.6, 3.8, -1.8) },
    };

    const petalMat = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERT,
      fragmentShader: PETAL_FRAG,
      uniforms: sharedUniforms,
      side: THREE.FrontSide,
    });

    const stemMat = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERT,
      fragmentShader: STEM_FRAG,
      uniforms: sharedUniforms,
      side: THREE.FrontSide,
    });

    const innerFilamentMat = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERT,
      fragmentShader: STEM_FRAG,
      uniforms: sharedUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const beadMat = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERT,
      fragmentShader: BEAD_FRAG,
      uniforms: sharedUniforms,
    });

    const obsidianCoreMat = new THREE.MeshBasicMaterial({ color: 0x010907 });

    const flowerRoot = new THREE.Group();
    flowerRoot.position.set(0.08, -0.36, 0);
    scene.add(flowerRoot);

    // 1. Bare Slender Curved Dual-Wall Crystal Stem (NO leaves, NO arrows)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, -5.2, -0.25),
      new THREE.Vector3(-0.56, -3.1, -0.10),
      new THREE.Vector3(-0.24, -1.25, 0.04),
      new THREE.Vector3(0.0, 0.42, 0.0),
    ]);
    const stemOuterGeo = new THREE.TubeGeometry(stemCurve, 64, 0.105, 24, false);
    const stemInnerGeo = new THREE.TubeGeometry(stemCurve, 56, 0.042, 16, false);
    flowerRoot.add(new THREE.Mesh(stemOuterGeo, stemMat));
    flowerRoot.add(new THREE.Mesh(stemInnerGeo, innerFilamentMat));

    // Blossom Head Group (tilts in 3/4 upward view matching video + responds interactively to scroll & drag/pointer)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.50, 0);
    flowerRoot.add(headGroup);

    // 2. Molten Fluted Glass Calyx Bowl
    const calyxGeo = createSculptedGlassCalyxGeometry();
    headGroup.add(new THREE.Mesh(calyxGeo, stemMat));

    // 3. Dark Obsidian Cushion Dome + 760 Cratered Fibonacci Spiral Seed Microbeads
    const craterPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const r = t * 0.87;
      // Vortex crater dip in middle, plump donut crown around r~0.52, rounding down at outer edge
      const y = -0.08 + 0.24 * Math.sin(Math.pow(t, 0.88) * Math.PI) * 0.92 + (1 - t) * 0.01;
      craterPts.push(new THREE.Vector2(r, y - 0.032));
    }
    const coreGeo = new THREE.LatheGeometry(craterPts, 48);
    headGroup.add(new THREE.Mesh(coreGeo, obsidianCoreMat));

    const SEED_COUNT = 760;
    const beadGeo = new THREE.SphereGeometry(0.034, 10, 8);
    const seedInstanced = new THREE.InstancedMesh(beadGeo, beadMat, SEED_COUNT);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dummy = new THREE.Object3D();

    for (let i = 0; i < SEED_COUNT; i++) {
      const t = i / SEED_COUNT;
      const rNorm = Math.sqrt(t);
      const r = rNorm * 0.87;
      const angle = i * goldenAngle;

      const domeY = -0.065 + 0.24 * Math.sin(Math.pow(rNorm, 0.88) * Math.PI) * 0.92;
      dummy.position.set(Math.cos(angle) * r, domeY, Math.sin(angle) * r);
      const s = 0.36 + Math.pow(rNorm, 0.65) * 0.72;
      dummy.scale.set(s, s * 0.92, s);
      dummy.rotation.set(r * 0.35, angle, 0);
      dummy.updateMatrix();
      seedInstanced.setMatrixAt(i, dummy.matrix);
    }
    seedInstanced.instanceMatrix.needsUpdate = true;
    headGroup.add(seedInstanced);

    // 4. Concave Cupped Crystal Petal Rings (3 primary rings + lower short cupped glass sepals = 74 petals)
    interface PetalNode {
      pivot: THREE.Group;
      ringIndex: number;
      baseAngle: number;
      closedPitch: number;
      openPitch: number;
    }
    const petals: PetalNode[] = [];
    const ringConfigs = [
      // Outer stately volumetric crystal petals (clean individual silhouette spacing)
      { count: 20, length: 2.04, width: 0.37, thick: 0.088, radius: 0.78, y: 0.02, closed: 0.42, open: 1.04 },
      // Mid overlapping crystal petals catching studio rim glints
      { count: 16, length: 1.66, width: 0.32, thick: 0.078, radius: 0.73, y: 0.06, closed: 0.30, open: 0.84 },
      // Inner shorter glass crown petals framing the Fibonacci crater cleanly
      { count: 12, length: 1.18, width: 0.25, thick: 0.064, radius: 0.67, y: 0.09, closed: 0.22, open: 0.62 },
      // Short sculptural glass calyx curls hugging underneath the outer bowl
      { count: 12, length: 0.62, width: 0.24, thick: 0.074, radius: 0.65, y: -0.05, closed: 0.68, open: 1.18 },
    ];

    const petalGeos: THREE.BufferGeometry[] = [];
    ringConfigs.forEach((cfg, rIdx) => {
      const pGeo = createCrystalPetalGeometry(cfg.length, cfg.width, cfg.thick);
      petalGeos.push(pGeo);
      const offsetAngle = rIdx * 0.145;

      for (let i = 0; i < cfg.count; i++) {
        const theta = (i / cfg.count) * Math.PI * 2 + offsetAngle;
        const holder = new THREE.Group();
        holder.rotation.y = theta;

        const pivot = new THREE.Group();
        pivot.position.set(0, cfg.y, cfg.radius);

        const mesh = new THREE.Mesh(pGeo, petalMat);
        // Subtle natural variation across petals
        mesh.rotation.z = ((i % 5) - 2) * 0.018;
        pivot.add(mesh);

        holder.add(pivot);
        headGroup.add(holder);

        petals.push({
          pivot,
          ringIndex: rIdx,
          baseAngle: theta,
          closedPitch: cfg.closed,
          openPitch: cfg.open,
        });
      }
    });

    // Interactive pointer hover + click caustic ripple pulse
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let rippleClock = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onPointerDown = () => {
      rippleClock = 1.25;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    const updateViewport = (w: number, h: number) => {
      const safeW = Math.max(1, w);
      const safeH = Math.max(1, h);
      camera.aspect = safeW / safeH;
      if (safeW < 768) {
        camera.position.set(0, -0.22, 13.8);
      } else {
        camera.position.set(0, 0.12, 9.6);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(safeW, safeH);
      composer.setSize(safeW, safeH);
      bloomPass.resolution.set(safeW, safeH);
    };
    updateViewport(container.clientWidth, container.clientHeight);

    const onResize = () => {
      if (!container) return;
      updateViewport(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let smoothedProgress = 0;
    let smoothedReveal = revealRef ? 0.16 : 1.0;
    let rafId = 0;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const targetP = Math.max(0, Math.min(1, progressRef.current));
      const targetR = revealRef ? Math.max(0.16, Math.min(1, revealRef.current)) : 1.0;

      const damp = 1 - Math.exp(-dt * 4.8);
      smoothedProgress += (targetP - smoothedProgress) * damp;
      smoothedReveal += (targetR - smoothedReveal) * damp;

      const ptrLerp = 1 - Math.exp(-dt * 3.4);
      pointer.x += (pointer.tx - pointer.x) * ptrLerp;
      pointer.y += (pointer.ty - pointer.y) * ptrLerp;

      if (rippleClock > 0) {
        rippleClock = Math.max(0, rippleClock - dt * 0.85);
      }

      const p = smoothedProgress;
      const bloom = Math.min(1.0, 0.36 + (1.0 - Math.pow(1.0 - Math.min(p * 1.15, 1.0), 1.9)) * 0.64);

      sharedUniforms.uTime.value = t;
      sharedUniforms.uProgress.value = p;
      sharedUniforms.uReveal.value = smoothedReveal;
      sharedUniforms.uRipple.value = rippleClock > 0 ? 1.25 - rippleClock : 0;

      // Dynamic key & rim studio light sweep reacting to both scroll and live mouse movement
      sharedUniforms.uKeyLight.value.set(
        2.6 + Math.sin(p * Math.PI * 1.6) * 2.8 + pointer.x * 2.6,
        5.0 - pointer.y * 1.8,
        4.4 + Math.cos(p * Math.PI) * 1.4
      );
      sharedUniforms.uRimLight.value.set(
        -4.4 - pointer.x * 1.8,
        3.6 + pointer.y * 1.2,
        -1.8
      );

      // Articulate concentric glass petal rings open in genuine 3D space
      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const ringDelay = pt.ringIndex * 0.075;
        const localBloom = Math.max(0, Math.min(1, (bloom - ringDelay) / (1 - ringDelay)));
        const breathe = Math.sin(t * 0.7 + pt.baseAngle * 2.0) * 0.014;
        pt.pivot.rotation.x =
          pt.closedPitch + (pt.openPitch - pt.closedPitch) * localBloom + breathe;
      }

      // Iconic 3/4 upward sculptural tilt matching the video pose + fluid scroll & pointer orbit
      headGroup.rotation.x = 0.72 - bloom * 0.14 + pointer.y * 0.11;
      headGroup.rotation.y = 0.16 + p * 0.72 + Math.sin(t * 0.25) * 0.04 + pointer.x * 0.18;
      headGroup.rotation.z = -0.19 + bloom * 0.07 - pointer.x * 0.04;

      flowerRoot.position.y = -0.56 + bloom * 0.22;
      flowerRoot.scale.setScalar(0.92 + bloom * 0.10);

      composer.render();
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      stemOuterGeo.dispose();
      stemInnerGeo.dispose();
      calyxGeo.dispose();
      coreGeo.dispose();
      beadGeo.dispose();
      petalGeos.forEach((g) => g.dispose());
      petalMat.dispose();
      stemMat.dispose();
      innerFilamentMat.dispose();
      beadMat.dispose();
      obsidianCoreMat.dispose();
      bloomPass.dispose();
      composer.dispose();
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
