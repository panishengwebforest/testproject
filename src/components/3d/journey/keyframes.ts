import { Color } from "three";
import { gsap } from "@/lib/animations";
import { PRODUCT_3D } from "@/lib/product3d";

/** Everything the scroll can change. One plain object, animated by one GSAP timeline (1 unit = 1 scene). */
const BASE = {
  cx: 0, cy: 0.5, cz: 8.6, ty: 0, // camera position and look-at height
  sx: 0, sy: 0, // composition shift, as a fraction of the viewport
  fx: 0, fy: 0, fz: 0, fr: 0, ft: 0, fs: 1, // Face Wash
  bx: 0, by: 0, bz: 0, br: 0, bt: 0, bs: 0, // Body Wash
  ox: -3.4, oz: -2.2, or: 0.9, os: 0, // carton
  spin: 0, mol: 0, blob: 0, mix: 0, swirl: 0, leaf: 0, floor: 1, key: 1,
  gr: 0, gg: 0, gb: 0, er: 0, eg: 0, eb: 0, // backdrop glow and edge
};
export type Rig = typeof BASE;

const tint = (glow: string, edge: string) => {
  const g = new Color(glow), e = new Color(edge);
  return { gr: g.r, gg: g.g, gb: g.b, er: e.r, eg: e.g, eb: e.b };
};
const F = PRODUCT_3D["face-wash"], B = PRODUCT_3D["body-wash"];

export const SCENES: Partial<Rig>[] = [
  /* 0 hero       */ { sx: 0.2, fr: -0.25, ft: -0.05, spin: 1, ...tint(F.glow, F.edge) },
  /* 1 discovery  */ { cz: 8.1, cy: 0.2, sx: -0.2, fr: 0.12, spin: 0, ft: 0.03, ox: -1.35, oz: -1.3, or: 0.42, os: 0.9, ...tint("#55805f", "#173B2B") },
  /* 2 ingredients*/ { cz: 5.5, cy: 0.75, ty: 0.42, sx: 0.14, fr: 1.15, ft: -0.06, ox: -4.5, os: 0, mol: 1, key: 0.85, ...tint("#28603f", "#07150e") },
  /* 3 transition */ { cz: 8.8, cy: 0.2, ty: 0, sx: 0, fr: 3.2, mol: 0, swirl: 1, floor: 0, ...tint("#5d5c86", "#151228") },
  /* 4 body       */ { cz: 8.5, cy: 0.35, sx: 0.2, br: -0.12, bt: -0.04, swirl: 0.2, floor: 1, ...tint(B.glow, B.edge) },
  /* 5 both       */ { cz: 12.2, cy: 0.4, sx: 0, sy: 0.005, fx: -1.1, fr: 0.14, ft: 0.02, bx: 1.1, br: -0.14, bt: -0.02, swirl: 0, ...tint("#f8f5ef", "#a9b6a0") },
  /* 6 philosophy */ { cz: 11.5, cy: 1.3, ty: 0.25, sx: 0.2, sy: 0, fx: -0.7, bx: 0.7, fr: 0.5, br: -0.5, leaf: 1, ...tint("#4b7657", "#11291d") },
  /* 7 shop       */ { cz: 12.2, cy: 0.45, ty: 0, sx: 0, sy: 0.09, fx: -0.72, bx: 0.72, fr: 0.1, br: -0.1, leaf: 0, ...tint("#fbf9f4", "#d6cdbb") },
];

export function createRig() {
  const rig: Rig = { ...BASE, ...SCENES[0] };
  const tl = gsap.timeline({ paused: true });
  // Tween only the keys a scene changes, so the transition below owns blob, mix, fs and bs.
  SCENES.slice(1).forEach((s, i) => tl.to(rig, { ...s, duration: 1, ease: "sine.inOut" }, i));
  // Face Wash -> liquid -> Body Wash. Scale swaps happen only while the liquid covers the bottle.
  const own = { overwrite: false } as const;
  tl.to(rig, { blob: 1, duration: 0.62, ease: "power2.inOut", ...own }, 2.1)
    .to(rig, { mix: 1, duration: 0.8, ease: "none", ...own }, 2.5)
    .to(rig, { fs: 0.001, duration: 0.16, ease: "none", ...own }, 2.78)
    .set(rig, { fx: -9, fs: 1 }, 2.98)
    .to(rig, { bs: 1, duration: 0.16, ease: "none", ...own }, 3.02)
    .to(rig, { blob: 0, duration: 0.62, ease: "power2.inOut", ...own }, 3.28);
  return { rig, tl };
}
