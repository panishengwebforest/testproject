"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
type Atom = ["C" | "O", number, number, number];
// Heavy-atom skeletons (schematic geometry, hydrogens omitted).
const MOLECULES: Record<string, { atoms: Atom[]; bonds: [number, number][] }> = {
  "Glycolic Acid": { atoms: [["O", -1.9, 0.2, 0], ["C", -0.7, -0.5, 0.2], ["C", 0.6, 0.3, 0], ["O", 0.6, 1.5, -0.2], ["O", 1.7, -0.5, 0.2]], bonds: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  "Lactic Acid": { atoms: [["C", -1.8, 0.6, 0], ["C", -0.6, -0.2, 0.2], ["O", -0.6, -1.4, 0.7], ["C", 0.7, 0.5, 0], ["O", 0.8, 1.7, -0.2], ["O", 1.8, -0.3, 0.2]], bonds: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]] },
  "Salicylic Acid": { atoms: [...Array.from({ length: 6 }, (_, i): Atom => ["C", -0.6 + Math.sin((i * Math.PI) / 3) * 1.15, Math.cos((i * Math.PI) / 3) * 1.15, 0]), ["C", 1.55, 1.2, 0], ["O", 1.6, 2.3, 0.1], ["O", 2.6, 0.55, -0.1], ["O", 1.45, -1.25, 0.1]], bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [6, 7], [6, 8], [2, 9]] },
  Gluconolactone: { atoms: [["O", 0, 1.15, 0.2], ["C", 1, 0.58, -0.2], ["C", 1, -0.58, 0.2], ["C", 0, -1.15, -0.2], ["C", -1, -0.58, 0.2], ["C", -1, 0.58, -0.2], ["O", 2, 1.2, -0.2], ["O", 2, -1.2, 0.3], ["O", 0, -2.3, 0], ["O", -2, -1.2, 0], ["C", -2, 1.2, 0.1], ["O", -2.1, 2.3, 0.3]], bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [2, 7], [3, 8], [4, 9], [5, 10], [10, 11]] },
};
export const hasMolecule = (n: string) => n in MOLECULES;
function Bond({ a, b }: { a: Atom; b: Atom }) {
  const { pos, quat, len } = useMemo(() => {
    const p = new THREE.Vector3(a[1], a[2], a[3]), q = new THREE.Vector3(b[1], b[2], b[3]), d = q.clone().sub(p);
    return { pos: p.clone().add(q).multiplyScalar(0.5), len: d.length(), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [a, b]);
  return <mesh position={pos} quaternion={quat}><cylinderGeometry args={[0.1, 0.1, len, 16]} /><meshPhysicalMaterial color="#efe8dc" roughness={0.3} clearcoat={0.5} /></mesh>;
}
/** Ball-and-stick mesh without its own canvas, for use inside any scene. */
export function MoleculeMesh({ name, carbon = "#7fb793", oxygen = "#d3b57c" }: { name: string; carbon?: string; oxygen?: string }) {
  const m = MOLECULES[name];
  if (!m) return <mesh><sphereGeometry args={[1.3, 32, 32]} /><meshPhysicalMaterial color={oxygen} roughness={0.08} clearcoat={1} /></mesh>;
  return (
    <group>
      {m.bonds.map(([i, j]) => <Bond key={`${i}-${j}`} a={m.atoms[i]} b={m.atoms[j]} />)}
      {m.atoms.map(([el, x, y, z], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[el === "O" ? 0.4 : 0.34, 24, 24]} /><meshPhysicalMaterial color={el === "O" ? oxygen : carbon} roughness={0.18} clearcoat={1} /></mesh>)}
    </group>
  );
}
function Shape({ name, still }: { name: string; still: boolean }) {
  const g = useRef<THREE.Group>(null), m = MOLECULES[name];
  useFrame((s, dt) => { if (!g.current) return; if (!still) g.current.rotation.y += Math.min(dt, 0.05) * 0.5; g.current.scale.setScalar(THREE.MathUtils.damp(g.current.scale.x, 1, 5, Math.min(dt, 0.05))); });
  return (
    <group ref={g} scale={still ? 1 : 0.3} rotation-x={0.2}>
      {m ? <>
        {m.bonds.map(([i, j]) => <Bond key={`${i}-${j}`} a={m.atoms[i]} b={m.atoms[j]} />)}
        {m.atoms.map(([el, x, y, z], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[el === "O" ? 0.4 : 0.34, 32, 32]} /><meshPhysicalMaterial color={el === "O" ? "#B99A64" : "#263C32"} roughness={0.2} clearcoat={1} /></mesh>)}
      </> : name === "Aloe Vera"
        ? Array.from({ length: 7 }, (_, i) => <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}><mesh position={[0.5, 0.1, 0]} rotation-z={-0.4} scale={[0.5, 1, 1]}><coneGeometry args={[0.35, 3, 24]} /><meshPhysicalMaterial color="#6f9a6b" roughness={0.35} clearcoat={0.6} /></mesh></group>)
        : <mesh><sphereGeometry args={[1.3, 48, 48]} /><meshPhysicalMaterial color="#d8b56c" roughness={0.08} clearcoat={1} transparent opacity={0.9} /></mesh>}
    </group>
  );
}
export default function MoleculeScene({ name, visible, still }: { name: string; visible: boolean; still: boolean }) {
  return (
    <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.5]} camera={{ fov: 35, position: [0, 0, 9] }}>
      <ambientLight intensity={0.5} /><directionalLight position={[3, 4, 5]} intensity={1.5} />
      <Environment resolution={128} frames={1}><color attach="background" args={["#89938a"]} /><Lightformer intensity={3} position={[-3, 2, 3]} scale={[2, 5, 1]} /><Lightformer intensity={2} position={[3, 3, 2]} scale={[2, 3, 1]} /></Environment>
      <Shape key={name} name={name} still={still} />
    </Canvas>
  );
}
