"use client";
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Html, Lightformer, Line, PerformanceMonitor } from "@react-three/drei";
import type { Product } from "@/types/product";
import { product3D } from "@/lib/product3d";
import { Model } from "../ProductScene";
import { MoleculeMesh } from "../MoleculeScene";
import { ProductBox3D } from "../ProductBox3D";
import { ProductHotspots } from "../ProductHotspots";
import { Backdrop, Botanicals, Droplets, GroundShadow, Liquid, SpeckField, Water } from "./Environment3D";
import type { Rig } from "./keyframes";

export interface Interaction { face: number; body: number; zoom: number; intro: number }
export interface JourneyProps {
  face: Product; body: Product; rig: RefObject<Rig>; input: RefObject<Interaction>;
  scene: number; active: number; selected: string | null; still: boolean; low: boolean; visible: boolean;
  onIngredient: (p: Product, i: number) => void; onSelect: (p: Product) => void; onReady: () => void; onLost: () => void;
}
const damp = THREE.MathUtils.damp;
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// Portrait screens: camera distance factor and vertical shift per scene, leaving the lower part for copy.
const PORTRAIT_FAR = [2, 2, 2.5, 1.9, 2.15, 1.5, 1.7, 1.55], PORTRAIT_Y = [-0.19, -0.19, -0.2, -0.08, -0.22, -0.12, -0.22, -0.04];
const MOL_POS: [number, number, number][] = [[-1.3, 1.05, 0.3], [1.28, 0.5, 0.3], [-1.22, -0.35, 0.5]];

function Ingredients({ face, rig, scene, active, still, onIngredient }: JourneyProps) {
  const group = useRef<THREE.Group>(null), items = useRef<(THREE.Group | null)[]>([]);
  const aspect = useThree((s) => s.size.width / s.size.height), kx = aspect < 1 ? 0.6 : 1;
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = rig.current; if (!group.current) return;
    group.current.visible = k.mol > 0.01;
    items.current.forEach((g, i) => {
      if (!g) return;
      if (!still) g.rotation.y += dt * 0.5;
      g.scale.setScalar(damp(g.scale.x, k.mol * (i === active ? 0.21 : 0.12) * (kx < 1 ? 0.8 : 1), 5, dt));
    });
  });
  return (
    <group ref={group}>
      {face.ingredients.map((it, i) => {
        const [x, y, z] = MOL_POS[i % 3], p: [number, number, number] = [x * kx, y, z];
        return (
          <group key={it.name}>
            <group position={p}><group ref={(g) => { items.current[i] = g; }} scale={0.001}><MoleculeMesh name={it.name} /></group></group>
            {scene === 2 && <>
              <Line points={[[p[0] * 0.72, y, z], [Math.sign(x) * 0.42, y * 0.8, 0.28]]} color="#efe8dc" lineWidth={1} transparent opacity={i === active ? 0.9 : 0.3} />
              <Html center position={[p[0], y - 0.42, z]} zIndexRange={[20, 10]}>
                <button type="button" onClick={() => onIngredient(face, i)} className={`tag ${i === active ? "is-active" : ""}`}>{it.name}</button>
              </Html>
            </>}
          </group>
        );
      })}
    </group>
  );
}

function Stage(props: JourneyProps) {
  const { face, body, rig, input, scene, selected, still, low, onIngredient, onSelect } = props;
  const f = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), o = useRef<THREE.Group>(null);
  const key = useRef<THREE.DirectionalLight>(null), rimA = useRef<THREE.PointLight>(null), rimB = useRef<THREE.PointLight>(null);
  const t = useRef(0), yaw = useRef({ f: 0, b: 0 }), pick = useRef({ f: 0, b: 0 }), frame = useRef({ far: 0, y: 0 });
  const drag = useRef<{ who: "face" | "body"; x: number; moved: number } | null>(null);
  const { gl, size } = useThree();
  const tintA = useRef(new THREE.Color(product3D(face.shape).light)), tintB = useRef(new THREE.Color(product3D(body.shape).light));

  useEffect(() => {
    const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; d.x = e.clientX; d.moved += Math.abs(dx); input.current[d.who] += dx * 0.011; };
    const end = (e: PointerEvent) => {
      const d = drag.current; if (!d) return;
      drag.current = null; gl.domElement.style.cursor = "";
      if (e.type === "pointerup" && d.moved < 6) onSelect(d.who === "face" ? face : body);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); };
  }, [gl, input, face, body, onSelect]);

  const handlers = (who: "face" | "body") => ({
    onPointerDown: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); drag.current = { who, x: e.clientX, moved: 0 }; gl.domElement.style.cursor = "grabbing"; },
    onPointerOver: () => { if (!drag.current) gl.domElement.style.cursor = "grab"; },
    onPointerOut: () => { if (!drag.current) gl.domElement.style.cursor = ""; },
  });

  useFrame(({ camera }, raw) => {
    const dt = Math.min(raw, 0.05), k = rig.current, c = input.current;
    if (!f.current || !b.current || !o.current) return;
    if (!still && !drag.current) t.current += dt * 0.4;
    const portrait = size.width < size.height, kx = portrait ? 0.78 : 1, intro = c.intro, away = 1 - intro;
    const spin = wrapAngle(t.current - 1.333 * Math.sin(t.current) + 0.1667 * Math.sin(2 * t.current)) * k.spin, sway = still ? 0 : Math.sin(t.current * 1.3) * 0.16;
    yaw.current.f = damp(yaw.current.f, k.fr + spin + sway + c.face, 6, dt);
    yaw.current.b = damp(yaw.current.b, k.br + sway + c.body, 6, dt);
    const duo = scene === 5;
    pick.current.f = damp(pick.current.f, duo && selected === face.id ? 1 : 0, 4, dt);
    pick.current.b = damp(pick.current.b, duo && selected === body.id ? 1 : 0, 4, dt);
    const bob = (p: number) => (still ? 0 : Math.sin(t.current * 2.4 + p) * 0.045);
    f.current.position.set(k.fx * kx, k.fy + bob(0) - away * 0.5, k.fz - away * 5 + pick.current.f * 0.8);
    f.current.rotation.set(0, yaw.current.f - away * 2, k.ft);
    f.current.scale.setScalar(Math.max(0.001, k.fs)); f.current.visible = k.fs > 0.01;
    b.current.position.set(k.bx * kx, k.by + bob(1.7), k.bz + pick.current.b * 0.8);
    b.current.rotation.set(0, yaw.current.b, k.bt);
    b.current.scale.setScalar(Math.max(0.001, k.bs)); b.current.visible = k.bs > 0.01;
    o.current.position.set(k.ox * (portrait ? 0.55 : 1), 0, k.oz); o.current.rotation.y = k.or; o.current.scale.setScalar(Math.max(0.001, k.os)); o.current.visible = k.os > 0.01;

    const fr = frame.current, wantFar = portrait ? PORTRAIT_FAR[scene] : size.width / size.height < 1.4 ? 1.2 : 1;
    fr.far = fr.far ? damp(fr.far, wantFar, still ? 60 : 3, dt) : wantFar;
    fr.y = damp(fr.y, portrait ? PORTRAIT_Y[scene] : 0, still ? 60 : 3, dt);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(k.cx, k.cy, (k.cz * fr.far) / c.zoom); cam.lookAt(0, k.ty, 0);
    const sx = portrait ? 0 : k.sx, sy = portrait ? fr.y : k.sy;
    cam.setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height);

    if (key.current) key.current.intensity = 1.9 * k.key * (0.1 + 0.9 * intro);
    if (rimA.current && rimB.current) {
      rimA.current.color.copy(tintA.current).lerp(tintB.current, k.mix); rimB.current.color.copy(rimA.current.color);
      rimA.current.position.x = -3 + Math.sin(k.fr + k.br) * 0.8;
      rimA.current.intensity = rimB.current.intensity = 16 * intro;
    }
  });

  return (
    <>
      <ambientLight intensity={0.28} />
      <directionalLight ref={key} position={[3, 5, 5]} intensity={1.9} />
      <pointLight ref={rimA} position={[-3, 1.5, -1.6]} /><pointLight ref={rimB} position={[3, 0.5, -1.8]} />
      <Backdrop {...props} /><Water {...props} /><SpeckField {...props} /><Droplets {...props} />
      <group ref={f} {...handlers("face")}><Model product={face} low={low} /></group>
      <group ref={b} {...handlers("body")}><Model product={body} low={low} /></group>
      <group ref={o}><ProductBox3D /></group>
      <Liquid {...props} /><Botanicals {...props} /><Ingredients {...props} />
      <GroundShadow rig={rig} place={(k) => [k.fx * (size.width < size.height ? 0.78 : 1), k.fz, k.fs * k.floor * input.current.intro]} />
      <GroundShadow rig={rig} place={(k) => [k.bx * (size.width < size.height ? 0.78 : 1), k.bz, k.bs * k.floor]} />
      <GroundShadow rig={rig} place={(k) => [k.ox * (size.width < size.height ? 0.55 : 1), k.oz, k.os]} />
      {scene === 4 && <ProductHotspots items={body.ingredients} active={null} onSelect={(i) => onIngredient(body, i)} />}
    </>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => { if (++n.current === 3) onReady(); });
  return null;
}

export default function JourneyScene(props: JourneyProps) {
  const { low, visible, onLost, onReady } = props;
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio, low ? 1.5 : 1.75));
  return (
    <Canvas frameloop={visible ? "always" : "never"} dpr={dpr} camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0.5, 8.6] }}
      style={{ touchAction: "pan-y" }} gl={{ antialias: true, powerPreference: "high-performance", toneMappingExposure: 1.12 }}
      onCreated={({ gl }) => { gl.domElement.style.touchAction = "pan-y"; gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); }); }}>
      <PerformanceMonitor flipflops={3} onDecline={() => setDpr((d) => Math.max(0.7, d - 0.25))} onFallback={() => setDpr(0.8)} />
      <Environment resolution={low ? 128 : 256} frames={1}>
        <color attach="background" args={["#4f5a53"]} />
        <Lightformer intensity={3.4} position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[1.4, 7, 1]} />
        <Lightformer intensity={2.4} position={[4, 1, 2]} rotation-y={-Math.PI / 3} scale={[0.9, 6, 1]} />
        <Lightformer intensity={2} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer intensity={1} position={[0, 1, 6]} scale={[5, 2, 1]} />
      </Environment>
      <Suspense fallback={null}><Stage {...props} /><Ready onReady={onReady} /></Suspense>
    </Canvas>
  );
}
