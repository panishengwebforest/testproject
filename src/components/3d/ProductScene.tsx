"use client";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, Environment, Lightformer, useGLTF } from "@react-three/drei";
import type { Product } from "@/types/product";
import { product3D } from "@/lib/product3d";
import { FaceWash3D } from "./FaceWash3D";
import { BodyWash3D } from "./BodyWash3D";
import { ProductHotspots } from "./ProductHotspots";

export interface Control { drag: number; dragging: boolean; zoom: number; scroll: number }

function GLBModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const { object, scale } = useMemo(() => {
    const object = scene.clone();
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    return { object, scale: 3.5 / (size.y || 1) };
  }, [scene]);
  return <Center><primitive object={object} scale={scale} /></Center>;
}

export function Model({ product, low }: { product: Product; low: boolean }) {
  if (product.model3D) return <GLBModel url={product.model3D} />;
  if (product.shape === "face-wash" && product.labelTexture) return <FaceWash3D labelTexture={product.labelTexture} low={low} />;
  return <BodyWash3D labelTexture={product.labelTexture} low={low} />;
}

function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const pos = useMemo(() => {
    let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Float32Array.from({ length: count * 3 }, (_, i) => (rnd() - 0.5) * (i % 3 === 2 ? 3 : 5));
  }, [count]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += Math.min(dt, 0.05) * 0.04; });
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial size={0.026} color="#A6B49D" transparent opacity={0.7} sizeAttenuation /></points>;
}

function Shadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(8,20,13,.6)"); g.addColorStop(0.5, "rgba(8,20,13,.2)"); g.addColorStop(1, "rgba(8,20,13,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh rotation-x={-Math.PI / 2} position-y={-1.98}><planeGeometry args={[2.7, 2.1]} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>;
}

function Rig({ product, control, still, low, hotspots, active, onSelect }: SceneProps) {
  const spin = useRef<THREE.Group>(null), float = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(product);
  const swap = useRef(0), t = useRef(0), yaw = useRef(-0.5);
  const { camera, size } = useThree();
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), c = control.current, s = spin.current, f = float.current;
    if (!s || !f || !c) return;
    if (!still && !c.dragging) t.current += dt * 0.42;
    // Full slow turn that lingers on the front of the pack.
    const auto = still ? 0 : t.current - 0.88 * Math.sin(t.current);
    yaw.current = THREE.MathUtils.damp(yaw.current, auto + c.drag + c.scroll * Math.PI * 0.9, 6, dt);
    const leaving = shown.id !== product.id;
    if (leaving && swap.current < 0.03) setShown(product);
    swap.current = still ? 1 : THREE.MathUtils.damp(swap.current, leaving ? 0 : 1, leaving ? 9 : 3.2, dt);
    if (still && leaving) setShown(product);
    const k = swap.current;
    s.rotation.y = yaw.current - (1 - k) * 2.4;
    s.scale.setScalar(0.6 + 0.4 * k);
    f.position.y = (still ? 0 : Math.sin(t.current * 2.6) * 0.06) - (1 - k) * 1.1 - c.scroll * 0.2;
    f.rotation.z = -0.05 + c.scroll * 0.16;
    const aspect = size.width / size.height;
    const z = Math.max(product3D(shown.shape).cameraZ, 2.35 / (2 * Math.tan(Math.PI / 12) * aspect)) / c.zoom;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.35 + c.scroll * 1.3, 5, dt);
    camera.lookAt(0, -0.05, 0);
  });
  return (
    <>
      <group ref={float}>
        <group ref={spin}><Model product={shown} low={low} /></group>
        {hotspots && shown.id === product.id && <ProductHotspots items={product.ingredients} active={active} onSelect={onSelect} />}
      </group>
      <Shadow />
      {!still && <Particles count={low ? 40 : 110} />}
    </>
  );
}

export interface SceneProps {
  product: Product; control: RefObject<Control>; still: boolean; low: boolean; hotspots: boolean;
  active: number | null; onSelect: (i: number) => void;
}
export default function ProductScene(props: SceneProps & { visible: boolean; onLost: () => void; onReady: () => void }) {
  const { visible, onLost, onReady, ...rig } = props;
  return (
    <Canvas frameloop={visible ? "always" : "never"} dpr={rig.low ? [1, 1.5] : [1, 2]} camera={{ fov: 30, position: [0, 0.35, 8.6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMappingExposure: 1.12 }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); })}>
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 5]} intensity={1.9} />
      <Environment resolution={rig.low ? 128 : 256} frames={1}>
        <color attach="background" args={["#59635c"]} />
        <Lightformer intensity={3.2} position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[1.6, 7, 1]} />
        <Lightformer intensity={2.2} position={[4, 1, 2]} rotation-y={-Math.PI / 3} scale={[1, 6, 1]} />
        <Lightformer intensity={2} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer intensity={1} position={[0, 1, 6]} scale={[5, 2, 1]} />
      </Environment>
      <Suspense fallback={null}><Rig {...rig} /><Ready onReady={onReady} /></Suspense>
    </Canvas>
  );
}
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => { onReady(); }, [onReady]);
  return null;
}
