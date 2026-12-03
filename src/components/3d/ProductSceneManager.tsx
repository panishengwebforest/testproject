"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Product } from "@/types/product";
import { CHAPTER_INDEX, FLOOR_Y, PLINTH_H, PORTRAIT } from "@/lib/scene-config";
import { setCursor } from "@/lib/cursor";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import { createFx } from "./bottleKit";
import { FaceWashModel } from "./FaceWashModel";
import { BodyWashModel } from "./BodyWashModel";
import { IngredientElements } from "./IngredientElements";
import { ContactBlob, SceneEnvironment } from "./Environment";
import { Lighting } from "./Lighting";
import { ProductCamera } from "./ProductCamera";

const damp = THREE.MathUtils.damp;
const TAU = Math.PI * 2;
type Who = "face" | "body";
const sweepAmount = (s: number) => THREE.MathUtils.smoothstep(1.25 - Math.abs(s), 0, 0.3);

export interface SceneManagerProps { face: Product; body: Product; onSelectProduct: (p: Product) => void }

/** Hairline callouts pinned to points on the Face Wash label (The Label chapter). */
function LabelCallouts({ product }: { product: Product }) {
  const on = useProductScene((s) => s.activeScene === CHAPTER_INDEX.label && s.status === "ready");
  if (!on) return null;
  const acids = product.ingredients.map((i) => i.name.replace(" Acid", "")).join(" · ");
  const pct = product.name.match(/^[\d.]+%\s*[A-Z-]+/)?.[0] ?? product.type;
  const notes: { at: [number, number, number]; k: string; v: string }[] = [
    { at: [0.3, 0.55, 0.42], k: "Formula", v: pct },
    { at: [0.36, -0.12, 0.37], k: "Actives", v: acids },
    { at: [0.3, -1.3, 0.42], k: "Net Qty · Skin", v: `${product.variants[0] ?? ""} · ${product.skinType ?? ""}` },
  ];
  return notes.map((n, i) => (
    <Html key={n.k} position={n.at} zIndexRange={[30, 20]} style={{ pointerEvents: "none" }}>
      <div className="callout" style={{ animationDelay: `${0.25 + i * 0.18}s` }}>
        <span className="callout-dot" /><span className="callout-line" />
        <span className="callout-text"><span className="eyebrow">{n.k}</span><span className="callout-v">{n.v}</span></span>
      </div>
    </Html>
  ));
}

/**
 * Owns the persistent scene graph. Products and effects are mounted once and stay mounted;
 * pose, scale, ghosting and highlights come from the rig every frame (no React re-renders).
 * Pointer input only layers a yaw offset, hover lift and parallax on top of the choreography.
 */
export function ProductSceneManager({ face, body, onSelectProduct }: SceneManagerProps) {
  const store = useSceneStore();
  const low = useProductScene((s) => s.tier === "mobile");
  const f = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null);
  const fxF = useMemo(() => createFx("#7fe0a8"), []), fxB = useMemo(() => createFx("#c6a6ff"), []);
  const s = useRef({ t: 0, yf: 0, yb: 0, lf: 0, lb: 0, pf: 0, pb: 0, df: 0, db: 0 });
  const drag = useRef<{ who: Who; x: number; moved: number } | null>(null);
  const gl = useThree((st) => st.gl);

  // Drag listens on window so a fast drag that leaves the bottle keeps rotating; the canvas has
  // touch-action: pan-y, so vertical swipes still scroll the page on touch screens.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") { store.input.px = (e.clientX / innerWidth) * 2 - 1; store.input.py = (e.clientY / innerHeight) * 2 - 1; }
      const d = drag.current; if (!d) return;
      const dx = e.clientX - d.x; d.x = e.clientX; d.moved += Math.abs(dx); store.input[d.who] += dx * 0.011;
    };
    const end = (e: PointerEvent) => {
      const d = drag.current; if (!d) return;
      drag.current = null; store.input.dragging = false;
      if (e.type === "pointerup" && d.moved < 6) onSelectProduct(d.who === "face" ? face : body);
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", end); addEventListener("pointercancel", end);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); };
  }, [store, face, body, onSelectProduct]);

  const handlers = (who: Who) => ({
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (store.get().status !== "ready") return;
      e.stopPropagation(); drag.current = { who, x: e.clientX, moved: 0 }; store.input.dragging = true;
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation(); store.input.hover = who;
      setCursor(store.get().activeScene === CHAPTER_INDEX.begin ? "View" : "Drag");
    },
    onPointerOut: () => { if (store.input.hover === who) store.input.hover = null; setCursor(null); },
  });
  useEffect(() => () => { gl.domElement.style.cursor = ""; setCursor(null); }, [gl]);

  useFrame(({ size }, raw) => {
    const dt = Math.min(raw, 0.05), k = store.rig, c = store.input, { activeScene, selected, still } = store.get();
    const fg = f.current, bg = b.current; if (!fg || !bg) return;
    const st = s.current;
    if (!still) st.t += dt;
    const portrait = size.width < size.height, spread = portrait ? PORTRAIT.spread : 1, away = 1 - c.intro;
    const lift = PLINTH_H * k.plinth;

    // Hero: a slow sway that keeps the label in view (never shows the blank back for long).
    // The label artwork only covers ~115 degrees of the wrap, so idle motion stays small enough
    // that the print always faces the camera.
    const sway = still ? 0 : Math.sin(st.t * 0.33) * 0.12 * k.turntable + Math.sin(st.t * 0.9) * 0.02;
    const par = still ? 0 : c.px * 0.06 * k.parallax;
    // A dragged product springs back to its choreographed pose once released.
    if (!c.dragging) { c.face = damp(c.face, 0, 1.6, dt); c.body = damp(c.body, 0, 1.6, dt); }
    st.yf = damp(st.yf, k.fr + sway + par + c.face + k.fspin * TAU, 3, dt);
    st.yb = damp(st.yb, k.br + sway * 0.4 + par + c.body + k.bspin * TAU, 3, dt);

    // The Pair: hover lifts a bottle and dims the other; selecting brings it forward.
    const duo = activeScene === CHAPTER_INDEX.pair;
    const hf = duo && (c.hover === "face" || selected === face.id) ? 1 : 0, hb = duo && (c.hover === "body" || selected === body.id) ? 1 : 0;
    st.lf = damp(st.lf, hf, 6, dt); st.lb = damp(st.lb, hb, 6, dt);
    st.pf = damp(st.pf, duo && selected === face.id ? 1 : 0, 4, dt); st.pb = damp(st.pb, duo && selected === body.id ? 1 : 0, 4, dt);
    st.df = damp(st.df, hb && !hf ? 1 : 0, 6, dt); st.db = damp(st.db, hf && !hb ? 1 : 0, 6, dt);

    const bob = (p: number) => (still ? 0 : Math.sin(st.t * 1.1 + p) * 0.05);
    const tiltX = still ? 0 : c.py * 0.045, tiltZ = still ? 0 : -c.px * 0.03;

    fg.position.set(k.fx * spread, k.fy + lift + bob(0) + st.lf * 0.18 - away * 1.7, k.fz + st.pf * 1.1);
    fg.rotation.set(tiltX, st.yf - away * 0.9, k.ft + tiltZ);
    fg.scale.setScalar(Math.max(0.0001, k.fs)); fg.visible = k.fs > 0.002;
    bg.position.set(k.bx * spread, k.by + lift + bob(1.7) + st.lb * 0.18, k.bz + st.pb * 1.1);
    bg.rotation.set(tiltX, st.yb, k.bt + tiltZ);
    bg.scale.setScalar(Math.max(0.0001, k.bs)); bg.visible = k.bs > 0.002;

    // Label sweep, ghosting and dimming are uniforms shared by each product's materials.
    fxF.uSweep.value = k.sweep; fxF.uSweepAmt.value = sweepAmount(k.sweep);
    fxB.uSweep.value = k.sweep; fxB.uSweepAmt.value = sweepAmount(k.sweep);
    fxF.uGhost.value = k.ghost; fxF.uDim.value = st.df; fxB.uDim.value = st.db;
  });

  return (
    <>
      <ProductCamera />
      <Lighting />
      <SceneEnvironment />
      {/* Face Wash gates the first frame; Body Wash streams in behind it without blocking. */}
      <group ref={f} {...handlers("face")}>
        <FaceWashModel product={face} low={low} fx={fxF} />
        <LabelCallouts product={face} />
      </group>
      <group ref={b} {...handlers("body")} visible={false}><Suspense fallback={null}><BodyWashModel product={body} low={low} fx={fxB} /></Suspense></group>
      <IngredientElements face={face} body={body} />
      <ContactBlob place={(k, p) => [k.fx * (p ? PORTRAIT.spread : 1), FLOOR_Y + PLINTH_H * k.plinth, k.fz, k.fs * k.floor * store.input.intro]} />
      <ContactBlob place={(k, p) => [k.bx * (p ? PORTRAIT.spread : 1), FLOOR_Y + PLINTH_H * k.plinth, k.bz, Math.min(1, k.bs) * k.floor]} />
    </>
  );
}
