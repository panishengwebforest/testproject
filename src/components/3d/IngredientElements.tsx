"use client";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Product } from "@/types/product";
import { CHAPTER_INDEX, INGREDIENT_ORBIT, PORTRAIT } from "@/lib/scene-config";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import { seeded, useEnv, vortex } from "./Environment";

const damp = THREE.MathUtils.damp;
const clampDt = (dt: number) => Math.min(dt, 0.05);

// ── Glycolic Acid: a faceted crystal druse ──────────────────────────────────
function Crystal({ low }: { low: boolean }) {
  const { geos, parts } = useMemo(() => {
    const r = seeded(5), parts: { pos: THREE.Vector3; quat: THREE.Quaternion; s: [number, number, number] }[] = [];
    const hex = (h: number) => new THREE.LatheGeometry([[0.001, -h], [0.12, -h * 0.62], [0.12, h * 0.62], [0.001, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    const geos = [hex(0.55), hex(0.42), hex(0.32)];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 9; i++) {
      const dir = new THREE.Vector3((r() - 0.5) * 1.6, 0.35 + r() * 0.9, (r() - 0.5) * 1.6).normalize();
      if (i === 0) dir.set(0.05, 1, 0.02).normalize();
      const s = i === 0 ? 1.25 : 0.55 + r() * 0.55;
      parts.push({ pos: dir.clone().multiplyScalar(0.06), quat: new THREE.Quaternion().setFromUnitVectors(up, dir), s: [s * (0.8 + r() * 0.4), s, s * (0.8 + r() * 0.4)] });
    }
    return { geos, parts };
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    // Faceted glass built from reflections, not transmission: on a transparent canvas the
    // transmission buffer has nothing behind it to refract, which reads as flat white facets.
    color: "#5fc795", emissive: new THREE.Color("#0f4a2c"), emissiveIntensity: 0.6, roughness: 0.04, metalness: 0.1, ior: 1.6,
    specularIntensity: 1, specularColor: new THREE.Color("#eafff2"), clearcoat: 1, clearcoatRoughness: 0.02,
    flatShading: true, envMapIntensity: 2.4, transparent: true, opacity: 0.82, iridescence: 0.5, iridescenceIOR: 1.35, depthWrite: true,
  }), [low]);
  useEffect(() => () => { geos.forEach((g) => g.dispose()); mat.dispose(); }, [geos, mat]);
  return (
    <group position-y={-0.25}>
      {parts.map((p, i) => <mesh key={i} geometry={geos[i % 3]} material={mat} position={p.pos} quaternion={p.quat} scale={p.s} castShadow />)}
    </group>
  );
}

// ── Lactic Acid: a soft milky orb with satellite droplets ──────────────────
function MilkOrb() {
  const ref = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    // Milky, subsurface-style: bright base, soft sheen at grazing angles, glossy clearcoat skin.
    color: "#fbf7ef", emissive: new THREE.Color("#3a352c"), emissiveIntensity: 0.35, roughness: 0.32,
    sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock }) => {
    const g = ref.current; if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((c, i) => {
      if (i === 0) { c.scale.set(1 + Math.sin(t * 1.3) * 0.02, 1 - Math.sin(t * 1.3) * 0.02, 1 + Math.sin(t * 1.3) * 0.02); return; }
      const a = t * (0.5 + i * 0.17) + i * 2.1;
      c.position.set(Math.cos(a) * (0.5 + i * 0.05), Math.sin(a * 1.3) * 0.18, Math.sin(a) * (0.5 + i * 0.05));
    });
  });
  return (
    <group ref={ref}>
      <mesh material={mat} castShadow><sphereGeometry args={[0.3, 64, 48]} /></mesh>
      {[0.085, 0.06, 0.045].map((s, i) => <mesh key={i} material={mat} scale={s}><sphereGeometry args={[1, 32, 24]} /></mesh>)}
    </group>
  );
}

// ── Salicylic Acid: a spray of white willow leaves on a bark twig ──────────
function willowLeaf() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 18), p = g.attributes.position, col: number[] = [];
  const edge = new THREE.Color("#f4efe5"), rib = new THREE.Color("#dcd2bf"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.075;
    p.setXYZ(i, x * w * 2, t * 0.95, Math.abs(x) * w * 0.9 - t * t * 0.16);
    c.copy(edge).lerp(rib, Math.max(0, 1 - Math.abs(x) * 5));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
function Willow() {
  const { geo, twig, leaves } = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0.08, 0, 0.04), new THREE.Vector3(-0.04, 0.5, 0));
    const leaves = Array.from({ length: 7 }, (_, i) => {
      const t = 0.2 + (i / 7) * 0.8, side = i % 2 ? 1 : -1, p = curve.getPoint(t);
      return { p, r: [0.2, side * 0.6 + i * 0.4, side * (0.75 - t * 0.35)] as [number, number, number], s: 0.85 - t * 0.25 };
    });
    return { geo: willowLeaf(), twig: new THREE.TubeGeometry(curve, 20, 0.012, 6), leaves };
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color("#fff6e2"), sheenRoughness: 0.5, side: THREE.DoubleSide, clearcoat: 0.35, clearcoatRoughness: 0.4 }), []);
  useEffect(() => () => { geo.dispose(); twig.dispose(); mat.dispose(); }, [geo, twig, mat]);
  return (
    <group rotation-z={-0.25}>
      <mesh geometry={twig}><meshStandardMaterial color="#8c7a63" roughness={0.85} /></mesh>
      {leaves.map((l, i) => <mesh key={i} geometry={geo} material={mat} position={l.p} rotation={l.r} scale={l.s} castShadow />)}
    </group>
  );
}

const FORMS: ((low: boolean) => ReactNode)[] = [(low) => <Crystal low={low} />, () => <MilkOrb />, () => <Willow />];
/** Orbit angle of each form around the bottle (0 = facing camera, negative = left). */
const ANGLES = [-0.95, 0.95, -0.42];
/** Where each hotspot label sits relative to its form. */
const SIDE: ("left" | "right" | "top")[] = ["left", "top", "left"];
const DOTS = ["#9fe3bd", "#f4ecdc", "#f1e2bf"];

/** Particles each form breaks into; they join the vortex. */
function Dissolve({ centers }: { centers: THREE.Vector3[] }) {
  const { rig, still, cfg } = useEnv();
  const n = Math.round(cfg.particles * 0.45);
  const { geo, seeds } = useMemo(() => {
    const r = seeded(13), g = new THREE.BufferGeometry(), col = new Float32Array(n * 3), c = new THREE.Color();
    const seeds = Array.from({ length: n }, (_, i) => {
      c.set(DOTS[i % 3]); col.set([c.r, c.g, c.b], i * 3);
      const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      return { d, rad: 0.15 + r() * 0.35, s: r() };
    });
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo: g, seeds };
  }, [n]);
  const mat = useMemo(() => new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, depthWrite: false, opacity: 0, sizeAttenuation: true, blending: THREE.NormalBlending }), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  const ref = useRef<THREE.Points>(null), v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const p = ref.current, k = rig; if (!p) return;
    const d = k.dissolve, sw = k.swirl;
    const alpha = Math.min(1, d * 5) * Math.min(1, sw * 1.6 + (1 - d));
    p.visible = alpha > 0.01; if (!p.visible) return;
    mat.opacity = alpha;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    seeds.forEach((s, i) => {
      v.copy(centers[i % 3]).addScaledVector(s.d, s.rad * (0.25 + d * 2.2));
      // Join the vortex: same funnel and phase as the motes.
      let r = Math.hypot(v.x, v.z), th = Math.atan2(v.z, v.x);
      const funnel = (0.5 + (v.y + 2.2) * 0.32) * (0.6 + s.s * 0.8);
      r = THREE.MathUtils.lerp(r, funnel, sw * 0.85);
      th += still ? 0 : vortex.phase * (1.1 / (0.35 + r)) * Math.min(1, sw * 2);
      pos.setXYZ(i, Math.cos(th) * r, v.y + Math.sin(th * 2 + s.s * 6) * 0.08 * sw, Math.sin(th) * r);
    });
    pos.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={6} />;
}

/**
 * Science chapter: Glycolic, Lactic and Salicylic Acid emerge and orbit the ghosted Face Wash.
 * One is highlighted at a time as the reader scrolls; each has a clickable hotspot that opens
 * the ingredient panel. In the Shift they dissolve into the particle vortex.
 */
function FaceIngredients({ product }: { product: Product }) {
  const store = useSceneStore();
  const { low, still } = { low: useProductScene((s) => s.tier === "mobile"), still: useProductScene((s) => s.still) };
  const on = useProductScene((s) => s.activeScene === CHAPTER_INDEX.science && s.status === "ready");
  const active = useProductScene((s) => s.activeIngredient);
  const portrait = useThree((s) => s.size.width < s.size.height);
  const root = useRef<THREE.Group>(null), slots = useRef<(THREE.Group | null)[]>([]), t = useRef(0);
  const centers = useMemo(() => [0, 1, 2].map(() => new THREE.Vector3()), []);
  const items = product.ingredients.slice(0, 3);

  useFrame((_, raw) => {
    const dt = clampDt(raw), k = store.rig, g = root.current; if (!g) return;
    if (!still) t.current += dt;
    const show = k.ing * (1 - k.dissolve);
    g.visible = show > 0.005;
    const spread = portrait ? PORTRAIT.spread * 0.85 : 1;
    g.position.set(k.fx * spread, 0, k.fz);
    const hi = store.get().activeIngredient;
    slots.current.forEach((s, i) => {
      if (!s) return;
      const a = ANGLES[i] + Math.sin(t.current * INGREDIENT_ORBIT.speed * 2 + i * 2.1) * 0.2;
      const r = INGREDIENT_ORBIT.radius * spread * (0.7 + 0.3 * k.ing);
      const y = INGREDIENT_ORBIT.heights[i] - (1 - k.ing) * 0.8 + Math.sin(t.current * 0.8 + i * 1.7) * 0.06;
      s.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      centers[i].copy(s.position).add(g.position);
      const target = show * (i === hi ? INGREDIENT_ORBIT.activeScale : 0.9);
      s.scale.setScalar(Math.max(0.0001, damp(s.scale.x, target, 6, dt)));
      const form = s.children[0]; if (form && !still) form.rotation.y += dt * (i === hi ? 0.45 : 0.2);
    });
  });

  return (
    <>
      <group ref={root} visible={false}>
        {items.map((it, i) => (
          <group key={it.name} ref={(g) => { slots.current[i] = g; }} scale={0.0001}>
            <group>{FORMS[i](low)}</group>
            {on && (
              <Html zIndexRange={[30, 20]} style={{ pointerEvents: "none" }}>
                <div className={`hs hs-${SIDE[i]} ${i === active ? "is-active" : ""}`}>
                  {SIDE[i] === "top"
                    ? <svg className="hs-line" width="2" height="84" aria-hidden><line x1="1" y1="0" x2="1" y2="84" /></svg>
                    : <svg className="hs-line" width="84" height="2" aria-hidden><line x1="0" y1="1" x2="84" y2="1" /></svg>}
                  <button type="button" className="hs-btn" aria-pressed={i === active} data-cursor="Open"
                    onClick={() => store.set({ note: { productId: product.id, index: i } })}>
                    <span className="hs-no">0{i + 1}</span>
                    <span className="hs-name">{it.name}</span>
                    <span className="hs-meta">{[it.amount, it.family].filter(Boolean).join(" · ")}</span>
                  </button>
                </div>
              </Html>
            )}
          </group>
        ))}
      </group>
      <Dissolve centers={centers} />
    </>
  );
}

export function IngredientElements({ face }: { face: Product; body: Product }) {
  return <FaceIngredients product={face} />;
}
