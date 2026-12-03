"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { capsule, createFx, profile, ribbedLathe, surfaceNoise, withFx, type BottleFx } from "./bottleKit";

export { profile, arc, capsule } from "./bottleKit";

const DUMMY = new THREE.Object3D();

/** The green / black specks suspended in the clear gel, visible above and below the label. */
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
      DUMMY.scale.set(0.5 + rnd() * 0.9, 0.4 + rnd() * 0.6, 0.5 + rnd() * 0.9);
      DUMMY.rotation.set(rnd() * 3, rnd() * 3, 0);
      DUMMY.updateMatrix(); m.setMatrixAt(i, DUMMY.matrix); m.setColorAt(i, colors[Math.floor(rnd() * colors.length)]);
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count, radius, bands, palette]);
  return <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}><icosahedronGeometry args={[0.0105, 0]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>;
}

/** Shared label texture loader: sRGB, max anisotropy, mipmapped. */
export function useLabel(src: string) {
  const gl = useThree((s) => s.gl);
  return useTexture(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  });
}

/** Plastic recipes shared by both bottles. */
export function plastics(fx: BottleFx, shellTint: string, gelTint: string, gelOpacity: number) {
  const noise = surfaceNoise();
  const cap = withFx(new THREE.MeshPhysicalMaterial({
    color: "#F3F2EE", roughness: 0.34, roughnessMap: noise, bumpMap: noise, bumpScale: 0.12,
    clearcoat: 0.32, clearcoatRoughness: 0.3, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#ffffff"),
  }), fx, { ghostFloor: 0.1 });
  const shell = withFx(new THREE.MeshPhysicalMaterial({
    color: shellTint, opacity: 0.2, roughness: 0.05, roughnessMap: noise, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 1.9, ior: 1.5, depthWrite: false,
  }), fx, { ghostFloor: 0.04 });
  const gel = withFx(new THREE.MeshPhysicalMaterial({ color: gelTint, opacity: gelOpacity, roughness: 0.18, depthWrite: false }), fx, { ghostFloor: 0.05 });
  const seam = new THREE.MeshStandardMaterial({ color: "#a9a7a0", roughness: 0.6 });
  return { cap, shell, gel, seam };
}

/** Label material: printed ink is varnished (glossier than the paper), plus the moving sweep. */
export function labelMaterial(tex: THREE.Texture, fx: BottleFx) {
  return withFx(new THREE.MeshPhysicalMaterial({
    map: tex, roughnessMap: tex, roughness: 0.6, clearcoat: 0.38, clearcoatRoughness: 0.2,
    sheen: 0.3, sheenRoughness: 0.45, sheenColor: new THREE.Color("#fff3df"), side: THREE.DoubleSide,
  }), fx, { sweep: true, ghostFloor: 0.05 });
}

const R = 0.491;
const BANDS: [number, number][] = [[0.925, 1.03], [-1.7, -1.57]];
const PALETTE = ["#14582e", "#101512", "#2f7d53"];

/**
 * 3% AHA-BHA Face Wash, measured off the pack photo (400px = 1 unit): clear PET bottle with
 * speckled gel, wrap label (real artwork), white press-top pump with a knurled collar.
 */
export function FaceWash3D({ labelTexture, low, fx }: { labelTexture: string; low: boolean; fx?: BottleFx }) {
  const tex = useLabel(labelTexture);
  const own = useMemo(() => fx ?? createFx("#8fe0b0"), [fx]);
  const seg = low ? 72 : 144;
  const g = useMemo(() => {
    const l = (p: [number, number][]) => new THREE.LatheGeometry(profile(p), seg);
    return {
      shell: l(capsule(R, -1.75, 1.065, 0.11)),
      gel: l(capsule(R - 0.035, -1.69, 1.03, 0.09)),
      label: new THREE.CylinderGeometry(R + 0.003, R + 0.003, 2.475, seg, 1, true),
      neck: l(capsule(0.29, 1.03, 1.12, 0.01)),
      // Collar: knurled lower band, smooth upper band, rounded shoulder.
      collar: ribbedLathe(capsule(0.335, 1.1, 1.58, 0.03), low ? 180 : 288, 72, 0.0055, 1.13, 1.4, 0.32),
      stem: l(capsule(0.236, 1.56, 1.71, 0.012)),
      disc: l([[0.001, 1.685], ...capsule(0.308, 1.685, 1.755, 0.03).slice(1, -1), [0.2, 1.752], [0.001, 1.748]]),
      seamA: new THREE.TorusGeometry(0.336, 0.0028, 6, seg),
      seamB: new THREE.TorusGeometry(0.309, 0.0024, 6, seg),
    };
  }, [seg, low]);
  const m = useMemo(() => ({ ...plastics(own, "#F3F8F4", "#E2EAE2", 0.55), label: labelMaterial(tex, own) }), [tex, own]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);
  return (
    <group>
      <mesh geometry={g.gel} material={m.gel} castShadow />
      <Specks count={low ? 220 : 460} radius={R} bands={BANDS} palette={PALETTE} />
      <mesh geometry={g.shell} material={m.shell} renderOrder={2} />
      <mesh geometry={g.label} material={m.label} rotation-y={Math.PI} position-y={-0.327} renderOrder={1} castShadow />
      <mesh geometry={g.neck} material={m.cap} castShadow />
      <mesh geometry={g.collar} material={m.cap} castShadow />
      <mesh geometry={g.seamA} material={m.seam} rotation-x={Math.PI / 2} position-y={1.43} />
      <mesh geometry={g.stem} material={m.cap} castShadow />
      <mesh geometry={g.disc} material={m.cap} castShadow />
      <mesh geometry={g.seamB} material={m.seam} rotation-x={Math.PI / 2} position-y={1.7} />
    </group>
  );
}
