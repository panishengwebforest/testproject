"use client";
import { Component, useLayoutEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Billboard, Center, useGLTF, useTexture } from "@react-three/drei";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import type { Product } from "@/types/product";
import { DECODERS, PRODUCT_HEIGHT } from "@/lib/scene-config";

/** Catches a failed load (404, bad file, decoder error) and renders the next fallback instead. */
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onError?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { if (process.env.NODE_ENV !== "production") console.warn("[3d] model fallback:", e); this.props.onError?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// One KTX2 transcoder for the whole app; it needs the renderer once to detect GPU formats.
let ktx2: KTX2Loader | null = null;
const getKTX2 = (gl: THREE.WebGLRenderer) => (ktx2 ??= new KTX2Loader().setTranscoderPath(DECODERS.basis).detectSupport(gl));

/** Shared material policy so every GLB responds to the studio lighting the same way. */
export function tuneMaterials(root: THREE.Object3D, anisotropy: number) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      const s = m as THREE.MeshStandardMaterial;
      if ("envMapIntensity" in s) s.envMapIntensity = Math.max(s.envMapIntensity ?? 1, 1.2);
      [s.map, s.emissiveMap].forEach((t) => { if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; } });
      [s.normalMap, s.roughnessMap, s.metalnessMap].forEach((t) => { if (t) t.anisotropy = anisotropy; });
      // Transparent shells (bottle plastic) must not hide the label/gel behind them.
      if (s.transparent) s.depthWrite = false;
    });
  });
}

/** GLB with Draco, Meshopt and KTX2 support. Cached per URL by drei; each use is a cheap clone. */
function GLBModel({ url }: { url: string }) {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(url, DECODERS.draco, true, (loader) => {
    (loader as unknown as { setKTX2Loader(l: KTX2Loader): void }).setKTX2Loader(getKTX2(gl));
  });
  const { object, scale } = useMemo(() => {
    const object = scene.clone(true);
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    return { object, scale: PRODUCT_HEIGHT / (size.y || 1) };
  }, [scene]);
  useLayoutEffect(() => tuneMaterials(object, Math.min(8, gl.capabilities.getMaxAnisotropy())), [object, gl]);
  return <Center><primitive object={object} scale={scale} /></Center>;
}

/** Last resort: the optimised product photo on a camera-facing card, at product height. */
function ImageCard({ src }: { src: string }) {
  const tex = useTexture(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; });
  const img = tex.image as { width: number; height: number } | undefined;
  const w = PRODUCT_HEIGHT * ((img?.width ?? 1) / (img?.height ?? 2));
  return <Billboard><mesh><planeGeometry args={[w, PRODUCT_HEIGHT]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh></Billboard>;
}

/**
 * Loads a product: GLB when products.json sets `model3D`, else the measured procedural bottle
 * (real label artwork wrapped on true-to-pack geometry), else the product photo.
 */
export function ProductModel({ product, procedural }: { product: Product; procedural: ReactNode }) {
  const image = product.fallbackImage ? <SceneBoundary fallback={null}><ImageCard src={product.fallbackImage} /></SceneBoundary> : null;
  const built = <SceneBoundary fallback={image}>{procedural}</SceneBoundary>;
  if (!product.model3D) return built;
  return <SceneBoundary fallback={built}><GLBModel url={product.model3D} /></SceneBoundary>;
}

/** Warm the cache for a product's GLB (no-op for products without one). */
export const preloadProductModel = (p: Product) => { if (p.model3D) useGLTF.preload(p.model3D, DECODERS.draco, true); };
