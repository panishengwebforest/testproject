import * as THREE from "three";

/**
 * Shared building blocks for the procedural bottles: lathe profiles, surface imperfection
 * textures and the per-product "fx" shader patch (label sweep, ghosting, dimming).
 */

/** Lathe profile from [radius, y] pairs. */
export const profile = (pts: [number, number][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
/** Quarter-circle fillet of radius c at the corner (r, y). */
export const arc = (r: number, y: number, c: number, top: boolean, n = 10): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * (Math.PI / 2);
    return top ? [r - c + Math.cos(a) * c, y - c + Math.sin(a) * c] : [r - c + Math.sin(a) * c, y + c - Math.cos(a) * c];
  });
/** Closed solid of revolution with bevelled top and bottom edges. */
export const capsule = (r: number, y0: number, y1: number, c: number): [number, number][] =>
  [[0.001, y0], ...arc(r, y0, c, false), ...arc(r, y1, c, true), [0.001, y1]];

/**
 * Lathe with fine vertical ribs pressed into the outer wall between y0 and y1 (cap knurling).
 * `ribs` grooves around the circumference, `depth` in world units.
 */
export function ribbedLathe(pts: [number, number][], segments: number, ribs: number, depth: number, y0: number, y1: number, minR: number) {
  const g = new THREE.LatheGeometry(profile(pts), segments);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (y < y0 || y > y1 || r < minR) continue;
    // Soft fade at both ends of the ribbed band so the ribs look moulded, not cut.
    const edge = Math.min(1, (y - y0) / 0.02, (y1 - y) / 0.02);
    const phi = Math.atan2(x, z), groove = Math.pow(0.5 + 0.5 * Math.cos(ribs * phi), 3);
    const k = (r - depth * groove * edge) / r;
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

let noiseTex: THREE.DataTexture | null = null;
/**
 * Tileable value noise used as roughness + bump on plastics. Perfect CG looks fake; a few percent
 * of roughness variation is what makes reflections break up like real moulded plastic.
 */
export function surfaceNoise() {
  if (noiseTex) return noiseTex;
  const n = 128, data = new Uint8Array(n * n * 4);
  let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const grid = Array.from({ length: 16 * 16 }, rnd);
  const at = (x: number, y: number) => grid[((y + 16) % 16) * 16 + ((x + 16) % 16)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = (x / n) * 16, fy = (y / n) * 16, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const v = THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(ix, iy), at(ix + 1, iy), sx), THREE.MathUtils.lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
    const grain = rnd() * 0.25, val = Math.round(255 * (0.72 + 0.2 * v + 0.08 * grain));
    const o = (y * n + x) * 4; data[o] = data[o + 1] = data[o + 2] = val; data[o + 3] = 255;
  }
  noiseTex = new THREE.DataTexture(data, n, n);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.repeat.set(3, 6);
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

/**
 * Per-product effect uniforms, shared by reference across that product's materials.
 * The scene writes `.value`s every frame; no material recompiles.
 */
export interface BottleFx {
  uSweep: { value: number }; // highlight direction, -1.2..1.2 (radians-ish around the bottle)
  uSweepAmt: { value: number }; // highlight strength
  uGhost: { value: number }; // 0 solid .. 1 translucent with fresnel rim
  uDim: { value: number }; // 0 normal .. 1 dimmed (the other product is focused)
  uRim: { value: THREE.Color }; // rim colour used while ghosted
}
export const createFx = (rim = "#8fe0b0"): BottleFx => ({
  uSweep: { value: -1.2 }, uSweepAmt: { value: 0 }, uGhost: { value: 0 }, uDim: { value: 0 }, uRim: { value: new THREE.Color(rim) },
});

/**
 * Injects the fx uniforms into a MeshPhysicalMaterial.
 * - sweep: a moving vertical highlight band, like a strip light sliding across the label
 * - ghost: fades the surface to a fresnel rim so ingredients read through the bottle
 * - dim:   darkens the product that is not in focus
 */
export function withFx<T extends THREE.MeshPhysicalMaterial>(m: T, fx: BottleFx, opts: { sweep?: boolean; ghostFloor?: number } = {}): T {
  m.transparent = true;
  const floor = (opts.ghostFloor ?? 0.08).toFixed(3);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fx);
    s.fragmentShader = "uniform float uSweep, uSweepAmt, uGhost, uDim;\nuniform vec3 uRim;\n" + s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `{
        vec3 fxN = normalize(normal);
        vec3 fxV = normalize(vViewPosition);
        float fxF = pow(1.0 - clamp(abs(dot(fxN, fxV)), 0.0, 1.0), 2.2);
        ${opts.sweep ? `vec3 fxD = normalize(vec3(sin(uSweep), 0.1, cos(uSweep)));
        float fxS = pow(max(dot(fxN, fxD), 0.0), 140.0) * 0.9 + pow(max(dot(fxN, fxD), 0.0), 18.0) * 0.12;
        outgoingLight += vec3(1.0, 0.95, 0.86) * fxS * uSweepAmt;` : ""}
        outgoingLight *= 1.0 - uDim * 0.42;
        outgoingLight = mix(outgoingLight, outgoingLight * 0.6 + uRim * fxF * 1.6, uGhost);
        diffuseColor.a *= mix(1.0, ${floor} + fxF * 0.85, uGhost);
      }
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `fx-${opts.sweep ? 1 : 0}-${floor}`;
  return m;
}
