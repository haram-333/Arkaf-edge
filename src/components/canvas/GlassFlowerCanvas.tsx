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
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vec4 worldPos = modelMatrix * localPos;
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * localNormal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// Sculpted dark smoked-emerald crystal glass shader with crisp Fresnel edges & zero white blowout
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
    // Tight high-exponent Fresnel so interior stays dark smoked glass and only rolled rims glow cleanly
    float fresnelMid = pow(1.0 - ndotv, 2.75);
    float edgeRazor = pow(1.0 - ndotv, 5.2);

    vec3 L1 = normalize(uKeyLight - vWorldPos * 0.14);
    vec3 L2 = normalize(uRimLight);
    vec3 L3 = normalize(vec3(0.0, -0.65, 0.90));

    float diffRim = max(dot(N, L2), 0.0) * 0.18;

    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    vec3 H3 = normalize(L3 + V);

    // Striated lengthwise glass vein modulation along curved petal belly
    float uSpan = cos(vUv.x * 6.2831853);
    float fineVeins = 0.62 + 0.38 * pow(abs(cos(uSpan * 3.14159 * 2.5)), 2.2);
    float innerGroove = smoothstep(0.14, 0.92, sin(vUv.y * 3.14159)) * (1.0 - abs(uSpan) * 0.5);

    // Crisp controlled studio softbox highlights (no muddy blowout)
    float bellySpec = pow(max(dot(N, H1), 0.0), 30.0) * fineVeins;
    float glintSpec = pow(max(dot(N, H1), 0.0), 84.0);
    float rimSpec = pow(max(dot(N, H2), 0.0), 38.0);
    float underSpec = pow(max(dot(N, H3), 0.0), 26.0) * 0.45;

    float rippleWave =
      exp(-pow((vUv.y - fract(uRipple * 0.85)) * 6.0, 2.0)) * step(0.001, uRipple) * 0.36;
    float tipFade = smoothstep(0.04, 0.30, vUv.y);

    // Smoked deep emerald glass interior -> cyan-emerald rim -> mint highlight crest
    vec3 obsidianGlass = vec3(0.003, 0.022, 0.017);
    vec3 seaEmerald = vec3(0.025, 0.34, 0.25);
    vec3 aquaRim = vec3(0.09, 0.78, 0.58);
    vec3 mintSpec = vec3(0.58, 0.96, 0.85);

    vec3 col = obsidianGlass;
    col += seaEmerald * (fresnelMid * 0.82 + diffRim + innerGroove * 0.12 * fineVeins) * (0.35 + 0.65 * tipFade);
    col += aquaRim * (edgeRazor * 1.12 + fresnelMid * 0.42 + bellySpec * 0.68 + rimSpec * 0.62 + underSpec + rippleWave);
    col += mintSpec * (glintSpec * 0.92 + edgeRazor * 0.32 + rimSpec * 0.25);

    // Filmic compression rolls off peaks gracefully so glass veins & overlapping outlines stay razor-sharp
    col = col / (1.0 + col * 0.62);

    float rev = clamp(uReveal, 0.0, 1.0);
    float revealGain = mix(0.22, 1.0, smoothstep(0.0, 1.0, rev));
    float contourFirst = mix(edgeRazor * 1.15 + fresnelMid * 0.45, 1.0, rev);
    col *= revealGain * contourFirst;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Sculpted double-wall translucent glass stem & 16-flute calyx cup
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
    float fresnel = pow(1.0 - ndotv, 2.5);
    float razor = pow(1.0 - ndotv, 5.0);

    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 48.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 34.0);
    float coreCaustic = pow(max(ndotv, 0.0), 5.5) * 0.20 * (0.8 + 0.2 * sin(vUv.y * 7.0 - uTime * 1.0));

    vec3 col = vec3(0.003, 0.020, 0.015);
    col += vec3(0.025, 0.34, 0.25) * (fresnel * 0.85 + coreCaustic);
    col += vec3(0.09, 0.78, 0.58) * (razor * 1.05 + spec2 * 0.68);
    col += vec3(0.58, 0.96, 0.85) * (spec1 * 0.88 + razor * 0.28);

    col = col / (1.0 + col * 0.55);
    col *= mix(0.20, 1.0, clamp(uReveal, 0.0, 1.0));

    float botFade = smoothstep(-5.25, -4.35, vWorldPos.y);
    gl_FragColor = vec4(col * botFade, 1.0);
  }
`;

// Crisp Fibonacci spiral microbead glass-and-chrome shader
const BEAD_FRAG = `
  uniform float uReveal;
  uniform vec3 uKeyLight;
  uniform vec3 uRimLight;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    vec3 L1 = normalize(uKeyLight);
    vec3 L2 = normalize(uRimLight);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.0);
    float diff = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 42.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);

    // Dark obsidian shadow base on each bead + sharp bright cyan-emerald rim crescent
    vec3 col = vec3(0.004, 0.028, 0.022);
    col += vec3(0.03, 0.42, 0.31) * (diff * 0.55 + fresnel * 0.88);
    col += vec3(0.14, 0.86, 0.64) * (fresnel * 0.85 + spec2 * 0.72);
    col += vec3(0.68, 0.98, 0.88) * (spec1 * 0.98);

    col = col / (1.0 + col * 0.48);
    col *= mix(0.24, 1.0, clamp(uReveal, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Sculpted closed-manifold gerbera petal with tapered lanceolate blade, rolled rounded glass walls,
 * deepest concave spoon channel along center, and raised micro-vein striations.
 */
function createCrystalPetalGeometry(length: number, maxWidth: number, thickness: number): THREE.BufferGeometry {
  const segU = 28;
  const segV = 34;
  const cols = segU + 1;
  const rows = segV + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / segV;

    // Sleek tapered gerbera shape: slender glass base -> smooth widest belly at v~0.58 -> refined rounded-lanceolate tip
    const baseTaper = Math.pow(Math.sin(Math.min(v / 0.58, 1.0) * Math.PI * 0.5), 0.68);
    const tipTaper = v > 0.58 ? Math.pow(Math.cos(((v - 0.58) / 0.42) * Math.PI * 0.5), 0.62) : 1.0;
    const widthProfile = Math.max(0.012, (0.20 + 0.80 * baseTaper) * Math.max(0.015, tipTaper));
    const halfW = maxWidth * 0.5 * widthProfile;

    // Thick blown-glass margin walls tapering gracefully at the tip
    const tCurve = Math.sin(Math.pow(v, 0.58) * Math.PI) * 0.65 + 0.35 * (1.0 - v);
    const halfT = Math.max(0.007, thickness * 0.5 * Math.max(0.14, tCurve) * Math.max(0.2, tipTaper));

    const archY = v * length;
    const scoopZ = -Math.sin(v * Math.PI) * (length * 0.11) + Math.pow(v, 2.2) * (length * 0.13);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const phi = uFrac * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const x = cosP * halfW;
      // Deeper U/spoon concave channel curling outer rim margins cleanly upward
      const crossCup = -Math.pow(cosP, 2.0) * (maxWidth * 0.25) * widthProfile * Math.sin(v * Math.PI);
      // Fine raised glass flutes inside the concave surface
      const veinFlutes =
        (sinP > 0 ? -1 : 1) * 0.005 * Math.cos(cosP * Math.PI * 3.0) * widthProfile * Math.sin(v * Math.PI);
      const z = scoopZ + crossCup + veinFlutes - sinP * halfT;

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
 * 16-flute sculpted molten glass calyx funnel smoothly connecting bare stem neck to seed bowl.
 */
function createSculptedGlassCalyxGeometry(): THREE.BufferGeometry {
  const segU = 64;
  const segV = 24;
  const cols = segU + 1;
  const rows = segV + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / segV;
    const y = -0.58 + v * 0.62;
    const baseR = 0.088 + Math.pow(v, 1.95) * 0.72;
    const fluteAmp = Math.sin(v * Math.PI) * 0.058 * Math.pow(v, 0.75);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const theta = uFrac * Math.PI * 2;
      const flute = Math.sin(theta * 16.0 + v * 1.2) * fluteAmp;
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
 * True interactive 3D Crystal-Glass Gerbera Daisy positioned cleanly below header typography:
 * volumetric sculpted petals, 900-bead cratered Fibonacci seed center (using instanceMatrix),
 * 16-flute molten calyx, bare dual-wall glass S-stem, and restrained UnrealBloom.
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
    camera.position.set(0, 0.14, 10.2);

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

    // Subtle controlled emerald highlight halo (zero white washout)
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(container.clientWidth, container.clientHeight);
    composer.addPass(new RenderPass(scene, camera));

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.24, // restrained crisp halo around glass rims
      0.42,
      0.66
    );
    composer.addPass(bloomPass);

    const sharedUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uReveal: { value: revealRef ? 0.16 : 1.0 },
      uRipple: { value: 0 },
      uKeyLight: { value: new THREE.Vector3(2.4, 5.2, 4.4) },
      uRimLight: { value: new THREE.Vector3(-4.4, 3.6, -2.0) },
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

    const obsidianCoreMat = new THREE.MeshBasicMaterial({ color: 0x010705 });

    const flowerRoot = new THREE.Group();
    flowerRoot.position.set(-0.22, -0.92, 0);
    scene.add(flowerRoot);

    // 1. Sleek Slender Bare Dual-Wall Crystal Stem exiting smoothly downward
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.68, -4.4, -0.20),
      new THREE.Vector3(-0.52, -2.6, -0.10),
      new THREE.Vector3(-0.22, -1.0, 0.03),
      new THREE.Vector3(0.0, 0.24, 0.0),
    ]);
    const stemOuterGeo = new THREE.TubeGeometry(stemCurve, 64, 0.084, 24, false);
    const stemInnerGeo = new THREE.TubeGeometry(stemCurve, 56, 0.032, 16, false);
    flowerRoot.add(new THREE.Mesh(stemOuterGeo, stemMat));
    flowerRoot.add(new THREE.Mesh(stemInnerGeo, innerFilamentMat));

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.26, 0);
    flowerRoot.add(headGroup);

    // 2. Sculpted 16-Flute Molten Glass Calyx Neck
    const calyxGeo = createSculptedGlassCalyxGeometry();
    headGroup.add(new THREE.Mesh(calyxGeo, stemMat));

    // 3. Dark Obsidian Dome Cushion + 900 Cratered Fibonacci Spiral Microbeads (true instancing!)
    const craterPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const r = t * 0.78;
      // Distinct vortex dip in center rising to a plump rounded torus shoulder at r ~ 0.56
      const y = -0.07 + 0.20 * Math.sin(Math.pow(t, 0.90) * Math.PI);
      craterPts.push(new THREE.Vector2(r, y - 0.024));
    }
    const coreGeo = new THREE.LatheGeometry(craterPts, 48);
    headGroup.add(new THREE.Mesh(coreGeo, obsidianCoreMat));

    const SEED_COUNT = 900;
    const beadGeo = new THREE.SphereGeometry(0.031, 10, 8);
    const seedInstanced = new THREE.InstancedMesh(beadGeo, beadMat, SEED_COUNT);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dummy = new THREE.Object3D();

    for (let i = 0; i < SEED_COUNT; i++) {
      const t = i / SEED_COUNT;
      const rNorm = Math.sqrt(t);
      const r = rNorm * 0.78;
      const angle = i * goldenAngle;

      const domeY = -0.055 + 0.20 * Math.sin(Math.pow(rNorm, 0.90) * Math.PI);
      dummy.position.set(Math.cos(angle) * r, domeY, Math.sin(angle) * r);
      const s = 0.34 + Math.pow(rNorm, 0.65) * 0.72;
      dummy.scale.set(s, s * 0.9, s);
      dummy.rotation.set(r * 0.32, angle, 0);
      dummy.updateMatrix();
      seedInstanced.setMatrixAt(i, dummy.matrix);
    }
    seedInstanced.instanceMatrix.needsUpdate = true;
    headGroup.add(seedInstanced);

    // 4. Compact Sleek Crystal Petal Rings framing the center seamlessly (zero hollow center gap)
    interface PetalNode {
      pivot: THREE.Group;
      ringIndex: number;
      baseAngle: number;
      closedPitch: number;
      openPitch: number;
    }
    const petals: PetalNode[] = [];
    const ringConfigs = [
      // Outer crisp tapered gerbera petals
      { count: 22, length: 1.62, width: 0.32, thick: 0.072, radius: 0.69, y: 0.00, closed: 0.44, open: 1.06 },
      // Mid overlapping glass blades
      { count: 18, length: 1.32, width: 0.27, thick: 0.064, radius: 0.65, y: 0.03, closed: 0.32, open: 0.86 },
      // Inner short crown petals hugging tightly around Fibonacci bead collar (zero gap!)
      { count: 16, length: 0.92, width: 0.22, thick: 0.055, radius: 0.60, y: 0.05, closed: 0.24, open: 0.64 },
      // Lower sculpted glass calyx bracts curled softly beneath outer ring
      { count: 14, length: 0.48, width: 0.20, thick: 0.062, radius: 0.58, y: -0.06, closed: 0.72, open: 1.22 },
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
        mesh.rotation.z = ((i % 5) - 2) * 0.016;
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

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let rippleClock = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onPointerDown = () => {
      rippleClock = 1.2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    let isMobile = false;
    const updateViewport = (w: number, h: number) => {
      const safeW = Math.max(1, w);
      const safeH = Math.max(1, h);
      isMobile = safeW < 768;
      camera.aspect = safeW / safeH;
      if (isMobile) {
        camera.position.set(0, -0.15, 13.6);
      } else {
        camera.position.set(0, 0.14, 10.2);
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
      const bloom = Math.min(1.0, 0.34 + (1.0 - Math.pow(1.0 - Math.min(p * 1.15, 1.0), 1.9)) * 0.66);

      sharedUniforms.uTime.value = t;
      sharedUniforms.uProgress.value = p;
      sharedUniforms.uReveal.value = smoothedReveal;
      sharedUniforms.uRipple.value = rippleClock > 0 ? 1.2 - rippleClock : 0;

      sharedUniforms.uKeyLight.value.set(
        2.4 + Math.sin(p * Math.PI * 1.5) * 2.4 + pointer.x * 2.4,
        5.0 - pointer.y * 1.6,
        4.2 + Math.cos(p * Math.PI) * 1.2
      );
      sharedUniforms.uRimLight.value.set(
        -4.2 - pointer.x * 1.6,
        3.5 + pointer.y * 1.1,
        -2.0
      );

      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const ringDelay = pt.ringIndex * 0.075;
        const localBloom = Math.max(0, Math.min(1, (bloom - ringDelay) / (1 - ringDelay)));
        const breathe = Math.sin(t * 0.7 + pt.baseAngle * 2.0) * 0.012;
        pt.pivot.rotation.x =
          pt.closedPitch + (pt.openPitch - pt.closedPitch) * localBloom + breathe;
      }

      // Iconic 3/4 upward tilt positioned cleanly below header typography & centered between panels
      headGroup.rotation.x = 0.72 - bloom * 0.14 + pointer.y * 0.10;
      headGroup.rotation.y = 0.16 + p * 0.68 + Math.sin(t * 0.25) * 0.04 + pointer.x * 0.16;
      headGroup.rotation.z = -0.18 + bloom * 0.06 - pointer.x * 0.04;

      if (isMobile) {
        flowerRoot.position.set(0, -0.35 + bloom * 0.15, 0);
        flowerRoot.scale.setScalar(0.84 + bloom * 0.08);
      } else {
        flowerRoot.position.set(-0.22, -0.96 + bloom * 0.14, 0);
        flowerRoot.scale.setScalar(0.76 + bloom * 0.08);
      }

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
