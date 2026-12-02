"use client";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/** Face Wash carton. Front panel is the real artwork; the other panels are plain because no photos of them were supplied. */
export function ProductBox3D() {
  const tex = useTexture("/images/products/face-wash/carton-front.webp", (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  return (
    <mesh position-y={0.02}>
      <boxGeometry args={[1.72, 3.64, 1.06]} />
      {[0, 1, 2, 3, 4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#f7f7f5" roughness={0.75} map={i === 4 ? tex : null} />)}
    </mesh>
  );
}
