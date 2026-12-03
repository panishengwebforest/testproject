"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import "./threeConsole";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect, type ChromaticAberrationEffect, type DepthOfFieldEffect } from "postprocessing";
import type { Product } from "@/types/product";
import { MIN_FPS, TIERS } from "@/lib/scene-config";
import { SceneContext, useProductScene, useSceneStore, type SceneStore } from "@/hooks/useProductScene";
import { ProductSceneManager } from "./ProductSceneManager";

/**
 * Fires once the products have rendered, after a one-second GPU benchmark at full quality that
 * runs hidden behind the preloader. The measured frame rate picks the quality level up front,
 * so slow GPUs never see a janky first scroll (the PerformanceMonitor remains as a safety net).
 */
function Ready({ onReady, onMeasured }: { onReady: () => void; onMeasured: (fps: number) => void }) {
  const s = useRef({ n: 0, t: 0, f: 0, done: false });
  useFrame((_, dt) => {
    const k = s.current; if (k.done) return;
    if (++k.n < 8) return; // warm-up: first frames include shader compilation
    k.t += dt; k.f++;
    if (k.t > 1.1 || k.f > 80) { k.done = true; onMeasured(k.f / k.t); onReady(); }
  });
  return null;
}
/** Benchmark thresholds (fps measured with DOF + bloom on). */
const pickQuality = (fps: number) => (fps >= 50 ? 2 : fps >= 30 ? 1 : 0);

/**
 * Tasteful post: bloom on highlights only, chromatic aberration only during the Shift, depth of
 * field that follows the product in focus. Grain and vignette are CSS overlays (free, and they
 * keep the transparent canvas's alpha clean). Parameters are written from the rig every frame.
 */
function Post({ dof }: { dof: boolean }) {
  const { rig } = useSceneStore();
  const bloom = useRef<BloomEffect>(null), ca = useRef<ChromaticAberrationEffect>(null), depth = useRef<DepthOfFieldEffect>(null);
  const caOffset = useMemo(() => new THREE.Vector2(), []), focus = useMemo(() => new THREE.Vector3(), []);
  const face = useMemo(() => new THREE.Vector3(), []), body = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = rig.bloom;
    caOffset.set(rig.ca * 0.0022, rig.ca * 0.0012);
    if (ca.current) ca.current.offset.copy(caOffset);
    if (depth.current) {
      face.set(rig.fx, rig.fy + 0.3, rig.fz); body.set(rig.bx, rig.by + 0.3, rig.bz);
      focus.copy(face).lerp(body, rig.focus);
      depth.current.target = focus;
    }
  });
  // Two fixed effect lists (EffectComposer does not like conditional children).
  const bloomFx = <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.86} luminanceSmoothing={0.18} intensity={0.35} radius={0.7} />;
  const caFx = <ChromaticAberration ref={ca} offset={caOffset} radialModulation modulationOffset={0.25} />;
  const tone = <ToneMapping mode={ToneMappingMode.NEUTRAL} />;
  // SMAA instead of MSAA: no multisampled depth blit, and crisper thin label type.
  return dof ? (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <DepthOfField ref={depth} target={[0, 0, 0]} focalLength={0.06} bokehScale={2.2} height={540} />
      {bloomFx}{caFx}{tone}<SMAA />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={0} enableNormalPass={false}>{bloomFx}{caFx}{tone}<SMAA /></EffectComposer>
  );
}

export interface ProductCanvasProps {
  store: SceneStore; face: Product; body: Product;
  onSelectProduct: (p: Product) => void; onReady: () => void; onLost: () => void;
}

/** The one WebGL canvas on the homepage. Loaded with next/dynamic (ssr: false). */
export default function ProductCanvas({ store, face, body, onSelectProduct, onReady, onLost }: ProductCanvasProps) {
  return <SceneContext.Provider value={store}><CanvasInner face={face} body={body} onSelectProduct={onSelectProduct} onReady={onReady} onLost={onLost} /></SceneContext.Provider>;
}

function CanvasInner({ face, body, onSelectProduct, onReady, onLost }: Omit<ProductCanvasProps, "store">) {
  const store = useSceneStore();
  const tier = useProductScene((s) => s.tier), visible = useProductScene((s) => s.visible), quality = useProductScene((s) => s.quality);
  const cfg = TIERS[tier];
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio, cfg.dpr));
  const dprRef = useRef(dpr);
  useEffect(() => { const d = Math.min(devicePixelRatio, cfg.dpr); dprRef.current = d; setDpr(d); }, [cfg.dpr]);
  // Slow GPU: first drop DOF + shadow map, then all post, then resolution; at the floor use the
  // static fallback. Verdicts are ignored while the scene settles (before the reveal, and for a
  // few seconds after every quality/DPR step), because shader recompiles read as "slow" frames.
  const guard = useRef(Infinity), floorHits = useRef(0);
  const settle = (ms: number) => { guard.current = performance.now() + ms; };
  const decline = () => {
    if (/[?&]pinq\b/.test(location.search)) return; // QA: ?debug3d&pinq keeps full quality while profiling
    if (performance.now() < guard.current) return;
    settle(4000);
    const q = store.get().quality;
    if (q > 0) return store.set({ quality: (q - 1) as 0 | 1 });
    if (dprRef.current > 0.75) { dprRef.current = Math.max(0.7, dprRef.current - 0.25); setDpr(dprRef.current); return; }
    if (++floorHits.current >= 2) onLost(); // still too slow at the lowest settings, twice in a row
  };
  const lost = useRef<(() => void) | null>(null);
  useEffect(() => () => lost.current?.(), []);
  const post = cfg.post && quality > 0;

  return (
    // Rendering stops entirely while the journey is off screen (frameloop "never").
    <Canvas frameloop={visible ? "always" : "never"} dpr={dpr} shadows={{ type: THREE.VSMShadowMap }}
      camera={{ fov: 30, near: 0.1, far: 80, position: [0, 0.5, 10] }}
      style={{ touchAction: "pan-y" }}
      gl={{ alpha: true, antialias: !post, powerPreference: "high-performance", premultipliedAlpha: true }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05;
        const el = gl.domElement, h = (e: Event) => { e.preventDefault(); onLost(); };
        el.style.touchAction = "pan-y";
        el.addEventListener("webglcontextlost", h);
        lost.current = () => el.removeEventListener("webglcontextlost", h);
      }}>
      <PerformanceMonitor flipflops={3} bounds={() => [MIN_FPS, 58]} onDecline={decline} />
      <Suspense fallback={null}>
        <ProductSceneManager face={face} body={body} onSelectProduct={onSelectProduct} />
        <Ready onReady={onReady} onMeasured={(fps) => {
          settle(6000); // let the reveal and any recompiles finish before the monitor may act
          if (/[?&]pinq\b/.test(location.search)) return;
          const q = Math.min(store.get().quality, pickQuality(fps)) as 0 | 1 | 2;
          store.set({ quality: q });
          if (/[?&]debug3d\b/.test(location.search)) console.info(`[3d] benchmark ${fps.toFixed(1)} fps -> quality ${q}`);
        }} />
      </Suspense>
      {post && <Post dof={cfg.dof && quality >= 2} />}
    </Canvas>
  );
}
