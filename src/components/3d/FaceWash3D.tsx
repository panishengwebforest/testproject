"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";

/** Lathe profile from [radius, y] pairs. Dimensions were measured off the pack photo (400px = 1 unit). */
export const profile = (pts: [number, number][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
export const arc = (r: number, y: number, c: number, top: boolean): [number, number][] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return top ? [r - c + Math.cos(a) * c, y - c + Math.sin(a) * c] : [r - c + Math.sin(a) * c, y + c - Math.cos(a) * c];
  });
export const capsule = (r: number, y0: number, y1: number, c: number): [number, number][] =>
  [[0.001, y0], ...arc(r, y0, c, false), ...arc(r, y1, c, true), [0.001, y1]];

const R = 0.491;
const DUMMY = new THREE.Object3D();

/** The green and black specks suspended in the clear gel, visible above and below the label. */
export function Specks({ count, radius, bands, palette }: { count: number; radius: number; bands: [number, number][]; palette: string[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const colors = palette.map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, r = radius * (0.72 + rnd() * 0.22);
      const [lo, hi] = bands[i % bands.length], y = lo + rnd() * (hi - lo);
      DUMMY.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      DUMMY.scale.setScalar(0.4 + rnd() * 0.9);
      DUMMY.rotation.set(rnd() * 3, rnd() * 3, 0);
      DUMMY.updateMatrix(); m.setMatrixAt(i, DUMMY.matrix); m.setColorAt(i, colors[Math.floor(rnd() * colors.length)]);
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count, radius, bands, palette]);
  return <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}><icosahedronGeometry args={[0.0105, 0]} /><meshStandardMaterial roughness={0.5} /></instancedMesh>;
}

const BANDS: [number, number][] = [[0.925, 1.025], [-1.69, -1.55]];
const PALETTE = ["#14582e", "#101512", "#2f7d53"];

export function FaceWash3D({ labelTexture, low }: { labelTexture: string; low: boolean }) {
  const tex = useTexture(labelTexture, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const seg = low ? 48 : 96;
  const g = useMemo(() => {
    const l = (p: [number, number][]) => new THREE.LatheGeometry(profile(p), seg);
    return {
      shell: l(capsule(R, -1.75, 1.065, 0.11)),
      gel: l(capsule(R - 0.035, -1.69, 1.03, 0.09)),
      neck: l(capsule(0.29, 1.03, 1.12, 0.01)),
      collar: l(capsule(0.335, 1.1, 1.58, 0.025)),
      stem: l(capsule(0.236, 1.56, 1.71, 0.01)),
      disc: l(capsule(0.308, 1.685, 1.755, 0.028)),
    };
  }, [seg]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  const cap = <meshPhysicalMaterial color="#f6f6f4" roughness={0.36} clearcoat={0.35} clearcoatRoughness={0.4} />;
  return (
    <group>
      <mesh geometry={g.gel}><meshPhysicalMaterial color="#dfe6e0" transparent opacity={0.5} roughness={0.15} depthWrite={false} /></mesh>
      <Specks count={low ? 220 : 460} radius={R} bands={BANDS} palette={PALETTE} />
      <mesh geometry={g.shell} renderOrder={2}><meshPhysicalMaterial color="#f3f7f4" transparent opacity={0.22} roughness={0.04} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.8} depthWrite={false} /></mesh>
      <mesh rotation-y={Math.PI} position-y={-0.327} renderOrder={1}>
        <cylinderGeometry args={[R + 0.003, R + 0.003, 2.475, seg, 1, true]} />
        <meshPhysicalMaterial map={tex} roughness={0.42} clearcoat={0.25} clearcoatRoughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.neck}>{cap}</mesh>
      <mesh geometry={g.collar}>{cap}</mesh>
      <mesh geometry={g.stem}>{cap}</mesh>
      <mesh geometry={g.disc}>{cap}</mesh>
    </group>
  );
}
