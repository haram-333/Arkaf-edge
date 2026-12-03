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

// High-contrast studio HDR reflection rig in pure pitch-black void -> dark crystal belly + glossy liquid-chrome softbox highlights
const STUDIO_ENV_GLSL = `
  vec3 sampleStudioEnv(vec3 R, float shift) {
    float cs = cos(shift);
    float sn = sin(shift);
    vec3 r = normalize(vec3(R.x * cs - R.z * sn, R.y, R.x * sn + R.z * cs));

    // Overhead front-left bright liquid-chrome softbox panel
    float overheadBox = smoothstep(0.64, 0.94, dot(r, normalize(vec3(0.14, 0.78, 0.61))));
    // Upper-left emerald-mint elongated studio strip
    float leftStrip = smoothstep(0.56, 0.90, dot(r, normalize(vec3(-0.76, 0.44, 0.47))));
    // Upper-right bright cyan-white kicker strip
    float rightStrip = smoothstep(0.66, 0.95, dot(r, normalize(vec3(0.75, 0.48, 0.45))));
    // Soft lower/back emerald rim strip lighting underside glass cups
    float lowerArc = smoothstep(0.42, 0.88, dot(r, normalize(vec3(0.08, -0.58, 0.81))));

    vec3 env = vec3(0.0);
    env += vec3(0.88, 0.98, 0.78) * (overheadBox * 1.12 + rightStrip * 1.15);
    env += vec3(0.62, 0.92, 0.58) * (leftStrip * 0.92 + overheadBox * 0.35);
    env += vec3(0.14, 0.55, 0.40) * (lowerArc * 0.55 + leftStrip * 0.30);
    return env;
  }
`;

const PETAL_FRAG = `
  uniform float uTime;
  uniform float uReveal;
  uniform float uProgress;
  uniform float uRipple;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  ${STUDIO_ENV_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewPos);
    vec3 R = reflect(-V, N);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    // Razor thin crystal edge contour leaving 80% of the curved petal center deep pine crystal
    float fresnelRim = pow(1.0 - ndotv, 3.3);
    float fresnelRazor = pow(1.0 - ndotv, 6.2);

    // Subtle lengthwise fluted glass capillary shimmer
    float uSym = cos(vUv.x * 6.2831853);
    float fineFlute = pow(abs(sin(uSym * 3.14159 * 2.0)), 6.0) * 0.16 * sin(vUv.y * 3.14159);

    float envShift = uPointer.x * 0.38 + sin(uProgress * 3.14159) * 0.45 + uTime * 0.06;
    vec3 studioRefl = sampleStudioEnv(R, envShift);

    // Clear glossy Fresnel reflectance weighting
    float fresnelReflectWeight = 0.06 + 0.94 * pow(1.0 - ndotv, 2.2);

    float rippleWave =
      exp(-pow((vUv.y - fract(uRipple * 0.85)) * 6.0, 2.0)) * step(0.001, uRipple) * 0.42;
    float tipFade = smoothstep(0.02, 0.25, vUv.y);

    // Pitch-deep dark crystal core + studio chrome reflections + #C6F29D rim contour
    vec3 obsidianCore = vec3(0.002, 0.015, 0.012);
    vec3 emeraldEdge = vec3(0.20, 0.62, 0.42);
    vec3 mintRim = vec3(0.776, 0.949, 0.616);

    vec3 col = obsidianCore;
    col += studioRefl * fresnelReflectWeight * (0.45 + 0.55 * tipFade);
    col += emeraldEdge * (fresnelRim * 0.95 + fineFlute * 0.65) * (0.30 + 0.70 * tipFade);
    col += mintRim * (fresnelRazor * 1.15 + rippleWave);

    // Gentle highlight compression so bright liquid chrome streaks gleam cleanly without white washout
    col = col / (1.0 + col * 0.52);

    float rev = clamp(uReveal, 0.0, 1.0);
    float silhouetteGate = mix(fresnelRazor * 1.2 + fresnelRim * 0.45, 1.0, rev);
    col *= mix(0.20, 1.04, rev) * silhouetteGate;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Hollow liquid-chrome glass stem & molten swirled calyx shader
const STEM_FRAG = `
  uniform float uTime;
  uniform float uReveal;
  uniform float uProgress;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  ${STUDIO_ENV_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewPos);
    vec3 R = reflect(-V, N);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.9);
    float razor = pow(1.0 - ndotv, 5.8);

    float envShift = uPointer.x * 0.35 + sin(uProgress * 3.14159) * 0.40;
    vec3 studioRefl = sampleStudioEnv(R, envShift);
    // Double coaxial glass refraction rail down center of stem tube
    float innerRail = pow(max(ndotv, 0.0), 10.0) * 0.28 * (0.85 + 0.15 * sin(vUv.y * 8.0 - uTime));

    vec3 col = vec3(0.002, 0.014, 0.011);
    col += studioRefl * (0.08 + 0.92 * fresnel);
    col += vec3(0.20, 0.62, 0.42) * (fresnel * 0.85 + innerRail);
    col += vec3(0.776, 0.949, 0.616) * (razor * 1.15);

    col = col / (1.0 + col * 0.50);
    col *= mix(0.20, 1.02, clamp(uReveal, 0.0, 1.0));

    float botFade = smoothstep(-5.25, -4.35, vWorldPos.y);
    gl_FragColor = vec4(col * botFade, 1.0);
  }
`;

// Large crisp Fibonacci chrome-glass pearls with dark gaps and liquid studio reflections
const BEAD_FRAG = `
  uniform float uReveal;
  uniform float uProgress;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  ${STUDIO_ENV_GLSL}

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    vec3 R = reflect(-V, N);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.3);
    float upwardFacing = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
    // Keep underside gaps between pearls deeply darkened for sharp contrast
    float ao = smoothstep(0.15, 0.85, upwardFacing);

    float envShift = uPointer.x * 0.35 + uProgress * 0.45;
    vec3 studioRefl = sampleStudioEnv(R, envShift);

    vec3 col = vec3(0.002, 0.012, 0.010);
    col += studioRefl * (0.28 + 0.72 * fresnel) * (0.35 + 0.65 * ao);
    col += vec3(0.22, 0.62, 0.44) * (fresnel * 0.75) * ao;

    col = col / (1.0 + col * 0.48);
    col *= mix(0.22, 1.04, clamp(uReveal, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Closed-manifold teardrop crystal gerbera petal converging seamlessly to a zero-width dome tip
 * (zero chiseled square endcaps) with cupped spoon curvature and thick rounded glass rims.
 */
function createCrystalPetalGeometry(length: number, maxWidth: number, thickness: number): THREE.BufferGeometry {
  const segU = 28;
  const segV = 42;
  const cols = segU + 1;
  const rows = segV + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < rows; iy++) {
    const t = iy / segV;
    // Concentrate extra rings cleanly around rounded petal tip (t -> 1.0)
    const v = 1.0 - Math.pow(1.0 - t, 1.25);

    // Classic sleek gerbera teardrop contour closing smoothly to a hairline rounded tip at v = 1.0
    const swell = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const tipCap = v < 0.72 ? 1.0 : Math.sqrt(Math.max(0.0, 1.0 - Math.pow((v - 0.72) / 0.28, 2.0)));
    const widthProfile = Math.max(0.002, (0.14 + 0.86 * swell) * (0.20 + 0.80 * tipCap));
    const halfW = maxWidth * 0.5 * widthProfile;

    const thickCap = v < 0.82 ? 1.0 : Math.sqrt(Math.max(0.0, 1.0 - Math.pow((v - 0.82) / 0.18, 2.0)));
    const halfT = Math.max(
      0.0015,
      thickness * 0.5 * (0.36 + 0.64 * Math.sin(v * Math.PI)) * thickCap
    );

    // Arch curving subtly forward/upward at belly and dropping slightly toward tip
    const archY = v * length;
    const scoopZ = -Math.sin(v * Math.PI) * (length * 0.12) + Math.pow(v, 2.1) * (length * 0.16);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const phi = uFrac * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const x = cosP * halfW;
      // U-shaped glass spoon walls curled cleanly toward camera/upward
      const crossCup = -Math.pow(cosP, 2.0) * (maxWidth * 0.24) * widthProfile * Math.sin(v * Math.PI);
      const centralChannel =
        sinP < 0 ? 0.010 * Math.exp(-cosP * cosP * 6.0) * Math.sin(v * Math.PI) : 0.0;
      const z = scoopZ + crossCup + centralChannel - sinP * halfT;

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
 * Molten swirled glass calyx collar connecting slender hollow stem to outer petal crown.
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
    const y = -0.56 + v * 0.58;
    const baseR = 0.082 + Math.pow(v, 2.1) * 0.64;
    const swirlAmp = Math.sin(v * Math.PI) * 0.052 * Math.pow(v, 0.8);

    for (let ix = 0; ix < cols; ix++) {
      const uFrac = ix / segU;
      const theta = uFrac * Math.PI * 2;
      const swirl = Math.sin(theta * 14.0 + v * 2.4) * swirlAmp;
      const r = baseR + swirl;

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
 * High-contrast studio-reflected 3D Crystal Gerbera Daisy matching the video aesthetic:
 * pitch-dark transparent crystal cores, razor Fresnel contours, glossy chrome-pearl seed spiral,
 * smooth teardrop MSAA petal tips, and scroll morphing from cupped upward pose to wide open bloom.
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

    // 4x MSAA HDR RenderTarget eliminates jagged staircase edges across stem & petal contours
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
      {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );
    const composer = new EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(dpr);
    composer.setSize(container.clientWidth, container.clientHeight);
    composer.addPass(new RenderPass(scene, camera));

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.28,
      0.46,
      0.62
    );
    composer.addPass(bloomPass);

    const sharedUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uReveal: { value: revealRef ? 0.16 : 1.0 },
      uRipple: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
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

    const obsidianCoreMat = new THREE.MeshBasicMaterial({ color: 0x010604 });

    const flowerRoot = new THREE.Group();
    flowerRoot.position.set(-0.22, -0.96, 0);
    scene.add(flowerRoot);

    // 1. Sleek S-curved hollow glass stem exiting softly below viewport
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.68, -4.4, -0.18),
      new THREE.Vector3(-0.50, -2.55, -0.08),
      new THREE.Vector3(-0.20, -0.95, 0.03),
      new THREE.Vector3(0.0, 0.22, 0.0),
    ]);
    const stemOuterGeo = new THREE.TubeGeometry(stemCurve, 72, 0.078, 36, false);
    const stemInnerGeo = new THREE.TubeGeometry(stemCurve, 64, 0.028, 24, false);
    flowerRoot.add(new THREE.Mesh(stemOuterGeo, stemMat));
    flowerRoot.add(new THREE.Mesh(stemInnerGeo, innerFilamentMat));

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.24, 0);
    flowerRoot.add(headGroup);

    // 2. Molten swirled glass calyx collar
    const calyxGeo = createSculptedGlassCalyxGeometry();
    headGroup.add(new THREE.Mesh(calyxGeo, stemMat));

    // 3. Concave Obsidian Crater Core + 460 Bold Chrome-Glass Fibonacci Pearls
    const craterPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const r = t * 0.76;
      const y = -0.08 + 0.19 * Math.sin(Math.pow(t, 0.88) * Math.PI);
      craterPts.push(new THREE.Vector2(r, y - 0.022));
    }
    const coreGeo = new THREE.LatheGeometry(craterPts, 52);
    headGroup.add(new THREE.Mesh(coreGeo, obsidianCoreMat));

    const SEED_COUNT = 460;
    const beadGeo = new THREE.SphereGeometry(0.043, 14, 10);
    const seedInstanced = new THREE.InstancedMesh(beadGeo, beadMat, SEED_COUNT);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dummy = new THREE.Object3D();

    for (let i = 0; i < SEED_COUNT; i++) {
      const t = i / SEED_COUNT;
      const rNorm = Math.sqrt(t);
      const r = rNorm * 0.75;
      const angle = i * goldenAngle;

      const domeY = -0.068 + 0.19 * Math.sin(Math.pow(rNorm, 0.88) * Math.PI);
      dummy.position.set(Math.cos(angle) * r, domeY, Math.sin(angle) * r);
      const s = 0.38 + Math.pow(rNorm, 0.62) * 0.72;
      dummy.scale.set(s, s * 0.88, s);
      dummy.rotation.set(r * 0.3, angle, 0);
      dummy.updateMatrix();
      seedInstanced.setMatrixAt(i, dummy.matrix);
    }
    seedInstanced.instanceMatrix.needsUpdate = true;
    headGroup.add(seedInstanced);

    // 4. Clean Individual Blown-Glass Spoon Petals (zero crowding, zero jagged lower bracts)
    interface PetalNode {
      pivot: THREE.Group;
      ringIndex: number;
      baseAngle: number;
      closedPitch: number;
      openPitch: number;
    }
    const petals: PetalNode[] = [];
    const ringConfigs = [
      // Main outer spoon petals: start cleanly flared -> widen gracefully toward camera at bloom end
      { count: 20, length: 1.56, width: 0.31, thick: 0.072, radius: 0.68, y: -0.01, closed: 0.68, open: 1.38 },
      // Mid overlapping crystal spoons sitting cleanly in gaps
      { count: 16, length: 1.30, width: 0.27, thick: 0.064, radius: 0.64, y: 0.02, closed: 0.46, open: 1.06 },
      // Inner short crown petals hugging seamlessly around Fibonacci bead perimeter
      { count: 12, length: 0.86, width: 0.21, thick: 0.052, radius: 0.60, y: 0.04, closed: 0.28, open: 0.76 },
    ];

    const petalGeos: THREE.BufferGeometry[] = [];
    ringConfigs.forEach((cfg, rIdx) => {
      const pGeo = createCrystalPetalGeometry(cfg.length, cfg.width, cfg.thick);
      petalGeos.push(pGeo);
      const offsetAngle = rIdx * 0.16;

      for (let i = 0; i < cfg.count; i++) {
        const theta = (i / cfg.count) * Math.PI * 2 + offsetAngle;
        const holder = new THREE.Group();
        holder.rotation.y = theta;

        const pivot = new THREE.Group();
        pivot.position.set(0, cfg.y, cfg.radius);

        const mesh = new THREE.Mesh(pGeo, petalMat);
        mesh.rotation.z = ((i % 5) - 2) * 0.014;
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
      const bloom = Math.min(1.0, 0.25 + (1.0 - Math.pow(1.0 - Math.min(p * 1.15, 1.0), 1.85)) * 0.75);

      sharedUniforms.uTime.value = t;
      sharedUniforms.uProgress.value = p;
      sharedUniforms.uReveal.value = smoothedReveal;
      sharedUniforms.uRipple.value = rippleClock > 0 ? 1.2 - rippleClock : 0;
      sharedUniforms.uPointer.value.set(pointer.x, pointer.y);

      // Continuous organic ambient wave + gentle breathing cycle even when pointer/scroll are idle
      const ambientBloom = Math.max(0.08, Math.min(1.04, bloom + Math.sin(t * 0.85) * 0.05));
      const floatY = Math.sin(t * 0.9) * 0.045;
      const floatX = Math.cos(t * 0.52) * 0.032;

      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const ringDelay = pt.ringIndex * 0.08;
        const localBloom = Math.max(0, Math.min(1, (ambientBloom - ringDelay) / (1 - ringDelay)));
        const breathe =
          Math.sin(t * 1.15 + pt.baseAngle * 2.0 - pt.ringIndex * 0.55) * 0.038 +
          Math.cos(t * 0.68 + pt.baseAngle * 3.0) * 0.016;
        pt.pivot.rotation.x =
          pt.closedPitch + (pt.openPitch - pt.closedPitch) * localBloom + breathe;
      }

      // Morph smoothly from cupped upward 3/4 gaze -> wide open crystal bloom + continuous 3D idle orbit
      headGroup.rotation.x =
        0.72 - bloom * 0.16 + Math.sin(t * 0.68 + 0.7) * 0.085 + pointer.y * 0.10;
      headGroup.rotation.y =
        0.14 +
        p * 0.56 +
        Math.sin(t * 0.54) * 0.22 +
        Math.cos(t * 0.27) * 0.08 +
        pointer.x * 0.16;
      headGroup.rotation.z =
        -0.18 + bloom * 0.05 + Math.cos(t * 0.46 + 0.4) * 0.065 - pointer.x * 0.04;

      flowerRoot.rotation.z = Math.sin(t * 0.52) * 0.032;

      if (isMobile) {
        flowerRoot.position.set(floatX * 0.6, -0.35 + bloom * 0.14 + floatY, 0);
        flowerRoot.scale.setScalar(0.84 + bloom * 0.08 + Math.sin(t * 0.85) * 0.01);
      } else {
        flowerRoot.position.set(-0.22 + floatX, -0.96 + bloom * 0.14 + floatY, 0);
        flowerRoot.scale.setScalar(0.76 + bloom * 0.08 + Math.sin(t * 0.85) * 0.01);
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
      renderTarget.dispose();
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
