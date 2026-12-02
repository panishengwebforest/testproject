"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { Specks, arc, capsule, profile } from "./FaceWash3D";

// Measured off the pack photo bw-1.jpg (426px = 1 unit).
const R = 0.563;
const BANDS: [number, number][] = [[0.91, 1.0], [-1.69, -1.59]];
const PALETTE = ["#17131d", "#2a2233", "#4a3a2a"];

const Label = ({ src, seg }: { src: string; seg: number }) => {
  const tex = useTexture(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  return (
    <mesh rotation-y={Math.PI} position-y={-0.338} renderOrder={1}>
      <cylinderGeometry args={[R + 0.003, R + 0.003, 2.47, seg, 1, true]} />
      <meshPhysicalMaterial map={tex} roughness={0.42} clearcoat={0.25} clearcoatRoughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
};

export function BodyWash3D({ labelTexture, low }: { labelTexture: string | null; low: boolean }) {
  const seg = low ? 48 : 96;
  const g = useMemo(() => {
    const l = (p: [number, number][]) => new THREE.LatheGeometry(profile(p), seg);
    // Thumb recess of the disc-top cap, wrapped around the front of the cap.
    const notch = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const u = (i / 24) * 2 - 1, th = u * 0.6;
      return new THREE.Vector3(Math.sin(th) * 0.3, 1.71 - 0.125 * Math.sqrt(Math.max(0, 1 - u ** 4)), Math.cos(th) * 0.3);
    }));
    return {
      shell: l(capsule(R, -1.75, 1.042, 0.11)), gel: l(capsule(R - 0.03, -1.7, 1.012, 0.1)),
      neck: l(capsule(0.232, 1.0, 1.12, 0.01)),
      cap: l([[0.001, 1.096], ...arc(0.298, 1.096, 0.012, false), ...arc(0.295, 1.715, 0.03, true), [0.16, 1.74], [0.001, 1.75]]),
      notch: new THREE.TubeGeometry(notch, 40, 0.009, 8),
    };
  }, [seg]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  const cap = <meshPhysicalMaterial color="#f4f4f2" roughness={0.34} clearcoat={0.4} clearcoatRoughness={0.35} />;
  return (
    <group>
      <mesh geometry={g.gel}><meshPhysicalMaterial color="#a084cf" transparent opacity={0.85} roughness={0.2} depthWrite={false} /></mesh>
      <Specks count={low ? 260 : 520} radius={R} bands={BANDS} palette={PALETTE} />
      <mesh geometry={g.shell} renderOrder={2}><meshPhysicalMaterial color="#d6c6ee" transparent opacity={0.25} roughness={0.04} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.6} depthWrite={false} /></mesh>
      {labelTexture && <Label src={labelTexture} seg={seg} />}
      <mesh geometry={g.neck}>{cap}</mesh>
      <mesh geometry={g.cap}>{cap}</mesh>
      <mesh geometry={g.notch}><meshStandardMaterial color="#b9b9b6" roughness={0.5} /></mesh>
    </group>
  );
}
