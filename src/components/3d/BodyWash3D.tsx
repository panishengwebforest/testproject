"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { arc, capsule, createFx, profile, type BottleFx } from "./bottleKit";
import { Specks, labelMaterial, plastics, useLabel } from "./FaceWash3D";

// Measured off the pack photo bw-1.jpg (426px = 1 unit).
const R = 0.563;
const BANDS: [number, number][] = [[0.91, 1.0], [-1.7, -1.59]];
const PALETTE = ["#17131d", "#2a2233", "#4a3a2a"];

function Label({ src, seg, fx }: { src: string; seg: number; fx: BottleFx }) {
  const tex = useLabel(src);
  const mat = useMemo(() => labelMaterial(tex, fx), [tex, fx]);
  const geo = useMemo(() => new THREE.CylinderGeometry(R + 0.003, R + 0.003, 2.47, seg, 1, true), [seg]);
  useEffect(() => () => { mat.dispose(); geo.dispose(); }, [mat, geo]);
  return <mesh geometry={geo} material={mat} rotation-y={Math.PI} position-y={-0.338} renderOrder={1} castShadow />;
}

/**
 * 8% AHA-BHA-PHA Body Wash: clear bottle with lavender speckled gel, wrap label (real artwork),
 * white flip-top disc cap with thumb recess and lid parting line.
 */
export function BodyWash3D({ labelTexture, low, fx }: { labelTexture: string | null; low: boolean; fx?: BottleFx }) {
  const own = useMemo(() => fx ?? createFx("#c6a6ff"), [fx]);
  const seg = low ? 72 : 144;
  const g = useMemo(() => {
    const l = (p: [number, number][]) => new THREE.LatheGeometry(profile(p), seg);
    // Thumb recess of the flip-top, wrapped around the front of the cap.
    const notch = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const u = (i / 24) * 2 - 1, th = u * 0.6;
      return new THREE.Vector3(Math.sin(th) * 0.3, 1.71 - 0.125 * Math.sqrt(Math.max(0, 1 - u ** 4)), Math.cos(th) * 0.3);
    }));
    return {
      shell: l(capsule(R, -1.75, 1.042, 0.11)), gel: l(capsule(R - 0.03, -1.7, 1.012, 0.1)),
      neck: l(capsule(0.232, 1.0, 1.12, 0.01)),
      cap: l([[0.001, 1.096], ...arc(0.298, 1.096, 0.014, false), ...arc(0.295, 1.715, 0.034, true), [0.17, 1.742], [0.001, 1.748]]),
      notch: new THREE.TubeGeometry(notch, 48, 0.009, 8),
      parting: new THREE.TorusGeometry(0.2985, 0.0026, 6, seg),
      base: new THREE.TorusGeometry(0.2985, 0.0022, 6, seg),
    };
  }, [seg]);
  const m = useMemo(() => plastics(own, "#E4D9F4", "#A387D2", 0.86), [own]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);
  return (
    <group>
      <mesh geometry={g.gel} material={m.gel} castShadow />
      <Specks count={low ? 260 : 520} radius={R} bands={BANDS} palette={PALETTE} />
      <mesh geometry={g.shell} material={m.shell} renderOrder={2} />
      {labelTexture && <Label src={labelTexture} seg={seg} fx={own} />}
      <mesh geometry={g.neck} material={m.cap} castShadow />
      <mesh geometry={g.cap} material={m.cap} castShadow />
      <mesh geometry={g.notch} material={m.seam} />
      <mesh geometry={g.parting} material={m.seam} rotation-x={Math.PI / 2} position-y={1.6} />
      <mesh geometry={g.base} material={m.seam} rotation-x={Math.PI / 2} position-y={1.13} />
    </group>
  );
}

export { createFx };
