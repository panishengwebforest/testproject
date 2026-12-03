"use client";
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import { TIERS } from "@/lib/scene-config";
import { setColor } from "./Environment";

/**
 * Golden-hour studio.
 *  - Key: low, warm, from the right; the only shadow caster (one soft VSM shadow map).
 *  - Fill: cool and soft from the front-left, keeps the label readable.
 *  - Rims: two accent lights behind the product carry the chapter colour
 *    (gold -> emerald -> violet -> gold), separating the silhouette from the backdrop.
 * Every colour and intensity comes from the rig, so chapters blend continuously.
 */
export function Lighting() {
  const { rig, input } = useSceneStore();
  const tier = useProductScene((s) => s.tier), quality = useProductScene((s) => s.quality);
  const shadows = quality >= 2 || (quality >= 1 && tier !== "mobile");
  const key = useRef<THREE.DirectionalLight>(null), fill = useRef<THREE.DirectionalLight>(null);
  const rimA = useRef<THREE.PointLight>(null), rimB = useRef<THREE.PointLight>(null), hemi = useRef<THREE.HemisphereLight>(null);

  useFrame(({ scene }) => {
    const k = rig, intro = input.intro;
    scene.environmentIntensity = k.env * (0.35 + 0.65 * intro);
    if (key.current) { setColor(key.current.color, k.key); key.current.intensity = k.keyI * (0.15 + 0.85 * intro); }
    if (fill.current) { setColor(fill.current.color, k.fill); fill.current.intensity = k.fillI; }
    if (rimA.current && rimB.current) {
      setColor(rimA.current.color, k.rim); rimB.current.color.copy(rimA.current.color);
      rimA.current.intensity = k.rimI * intro; rimB.current.intensity = k.rimI * 0.7 * intro;
    }
    if (hemi.current) setColor(hemi.current.groundColor, k.bgBottom);
  });

  const map = TIERS[tier].shadowMap;
  return (
    <>
      <hemisphereLight ref={hemi} args={["#fff8ee", "#d9c9ad", 0.35]} />
      <directionalLight ref={key} position={[6.5, 4.2, 3.2]} intensity={2.6} castShadow={shadows}
        shadow-mapSize={[map, map]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7}
        shadow-camera-near={1} shadow-camera-far={24} shadow-radius={9} shadow-blurSamples={16} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <directionalLight ref={fill} position={[-5, 2, 5]} intensity={0.55} />
      <pointLight ref={rimA} position={[-2.6, 2.2, -2.4]} intensity={0} distance={14} decay={2} />
      <pointLight ref={rimB} position={[2.8, 0.4, -2.6]} intensity={0} distance={14} decay={2} />
    </>
  );
}
