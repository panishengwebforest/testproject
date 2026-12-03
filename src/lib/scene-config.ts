import { PALETTE } from "@/lib/palette";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  THE RITUAL: single source of truth for the homepage 3D story.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * How it works
 *  - The whole scene is described by ONE flat object, the `Rig` (camera, both products, lights,
 *    colour grade, effects). The master GSAP timeline (ScrollSceneController) tweens it and every
 *    3D component reads it each frame. Nothing else moves the camera, products or lights.
 *  - Timeline time is measured in chapters: time `i` = the moment chapter i's section top reaches
 *    the top of the viewport. While a chapter's copy is pinned (sticky) the scene plays that
 *    chapter's "beats"; as its copy scrolls away the rig blends into the next chapter's pose.
 *  - Colours are CSS strings; GSAP interpolates them and the scene parses them per frame.
 *
 * To tune a shot, edit that chapter's `rig` below. Keys you leave out keep the previous chapter's
 * value, so each chapter only lists what changes.
 */

const BASE = {
  // ── Camera ───────────────────────────────────────────────────────────────
  cx: 0, cy: 0.55, cz: 10.4, // position (world units; product height = 3.5)
  tx: 0, ty: 0.05, tz: 0, // look-at target
  fov: 30, // vertical field of view, degrees
  sx: 0, sy: 0, // composition shift as a fraction of the viewport (+x = product sits right)
  orbit: 0, // camera yaw around the target, radians (choreographed)
  drift: 0, // slow idle orbit amplitude, radians (final chapter)
  parallax: 1, // mouse-parallax strength 0..1

  // ── Face Wash ────────────────────────────────────────────────────────────
  fx: 0, fy: 0, fz: 0, // position
  fr: -0.05, // yaw (radians; 0 = label faces camera)
  ft: 0, // roll / tilt
  fs: 1, // scale (0 = gone)
  fspin: 0, // extra full turns (vortex)
  ghost: 0, // 0 = solid, 1 = translucent ghost with fresnel rim (Science chapter)
  turntable: 1, // auto-rotation that lingers on the label (0..1)

  // ── Body Wash ────────────────────────────────────────────────────────────
  bx: 0, by: -0.6, bz: 0,
  br: -0.15, bt: 0, bs: 0, bspin: 0,

  // ── Story beats ──────────────────────────────────────────────────────────
  sweep: -1.2, // specular sweep across the labels (-1.2 .. 1.2, off-label at the ends)
  ing: 0, // ingredient forms emerge 0..1
  dissolve: 0, // ingredient forms dissolve into particles 0..1
  swirl: 0, // particle vortex 0..1
  petals: 0, // lavender petals 0..1
  leaves: 0, // botanical silhouettes 0..1
  shafts: 0.6, // golden light shafts 0..1
  dust: 1, // floating dust motes 0..1
  pollen: 0, // warm pollen (Roots) 0..1
  drop: 1, // hero droplet + caustic ripple 0..1
  plinth: 0, // shared pedestal 0..1
  floor: 1, // floor caustics + contact shadows 0..1

  // ── Colour grade (CSS backdrop behind the transparent canvas) ───────────
  bgTop: PALETTE.ivory as string,
  bgBottom: "#E9DEC8",
  glow: "#F7E3BB", // soft halo behind the product
  fog: PALETTE.cream as string, // depth fog colour for the 3D layer (leaves, particles)
  mote: "#E8C98F", // dust / particle tint

  // ── Lights ───────────────────────────────────────────────────────────────
  key: "#FFE6C4", keyI: 2.6, // warm golden-hour key (casts the shadow)
  fill: "#DDE6F2", fillI: 0.55, // cool fill
  rim: "#E9C98A", rimI: 22, // accent rim light (product colour)
  env: 1.0, // environment reflection intensity

  // ── Post-processing ──────────────────────────────────────────────────────
  bloom: 0.35, // bloom intensity (threshold is high: highlights only)
  ca: 0, // chromatic aberration (Shift chapter only)
  focus: 0, // depth of field: 0 = face wash, 1 = body wash, 0.5 = both
  heroText: 1, // giant hero headline behind the bottle
};
export type Rig = typeof BASE;

export type ChapterId = "awaken" | "label" | "science" | "shift" | "immersion" | "pair" | "roots" | "begin";
export interface Chapter {
  id: ChapterId;
  /** Display number and name for the chapter indicator. */
  no: string;
  name: string;
  /** Section height in svh. Longer = more scroll time for its beats. */
  height: number;
  /** Text colour on this chapter's backdrop. */
  tone: "dark" | "light";
  /** Which product the drag / focus controls act on. */
  product: "face" | "body" | "both";
  /** Rig keys this chapter changes. */
  rig: Partial<Rig>;
  /** Easing for the blend INTO this chapter. */
  ease?: string;
}

const F = PALETTE;

export const CHAPTERS: Chapter[] = [
  {
    id: "awaken", no: "01", name: "Awaken", height: 200, tone: "dark", product: "face",
    rig: {},
  },
  {
    id: "label", no: "02", name: "The Label", height: 220, tone: "dark", product: "face",
    rig: {
      cz: 7.7, cy: 0.35, ty: 0.15, sx: -0.2, orbit: -0.32, fr: 0.06, ft: 0.02, turntable: 0, parallax: 0.6,
      heroText: 0, drop: 0, shafts: 0.35,
      bgTop: "#F3ECDD", bgBottom: "#E4D6BD", glow: "#F4DDB2", mote: "#D9B878",
      key: "#FFE2BC", keyI: 2.8, rim: "#B9D3B0", rimI: 20, focus: 0,
    },
  },
  {
    id: "science", no: "03", name: "The Science", height: 320, tone: "light", product: "face",
    rig: {
      cz: 9.4, cy: 0.5, ty: 0.12, sx: 0.2, orbit: 0, fr: -0.05, ft: 0, ghost: 1, ing: 1, parallax: 0.8, shafts: 0,
      bgTop: "#1B3A27", bgBottom: "#0F2117", glow: "#2E6A47", fog: "#12281B", mote: "#9CCB9F",
      key: "#F2F7EE", keyI: 1.8, fill: "#9EC4AE", fillI: 0.7, rim: "#6FD39A", rimI: 34, env: 0.9, bloom: 0.55,
    },
  },
  {
    id: "shift", no: "04", name: "The Shift", height: 260, tone: "light", product: "body",
    rig: {
      // Most of this chapter is authored explicitly in SHIFT below. Camera keys blend in as the
      // Science copy leaves; GRADE_KEYS (colours, lights) follow SHIFT.grade instead.
      cz: 10.8, cy: 0.4, ty: 0.1, sx: 0, dust: 0.6,
      bgTop: "#2B1C47", bgBottom: "#140D22", glow: "#6E4BA8", fog: "#1C1330", mote: "#CDB8F0",
      key: "#F3EEFF", keyI: 2, fill: "#BFA9E8", fillI: 0.6, rim: "#A57EE8", rimI: 36, env: 0.95, bloom: 0.6,
    },
  },
  {
    id: "immersion", no: "05", name: "Immersion", height: 220, tone: "light", product: "body",
    rig: {
      cx: 0, cy: -0.7, cz: 9.9, ty: 0.2, fov: 28, sx: 0.19, orbit: 0.12, br: -0.12, parallax: 0.8,
      petals: 1, dust: 0.5,
      bgTop: "#33215A", bgBottom: "#170F27", glow: "#7C58BC", mote: "#CDB8F0",
      rimI: 30, rim: "#B48CFF", key: "#FFF4EA", keyI: 2.3, bloom: 0.55, focus: 1,
    },
  },
  {
    id: "pair", no: "06", name: "The Pair", height: 200, tone: "dark", product: "both",
    rig: {
      cx: 0, cy: 1.15, cz: 13.8, ty: -0.3, fov: 30, sx: 0, sy: 0.085, orbit: 0, parallax: 0.5,
      // fspin 1 = one full turn = same pose as 0, so the Face Wash unwinds only 0.4 turn on its way back.
      fx: -1.15, fy: 0, fz: 0, fr: 0.16, fs: 1, fspin: 1, ghost: 0, bx: 1.15, br: -0.16, petals: 0, swirl: 0, dust: 0.7, plinth: 1,
      bgTop: "#F4EEE3", bgBottom: "#E3D8C4", glow: "#FBF3E3", fog: PALETTE.cream, mote: "#D8BE8A",
      key: "#FFF1DE", keyI: 2.6, fill: "#E4E9F2", fillI: 0.6, rim: "#E7CFA0", rimI: 18, env: 1.05, bloom: 0.3, focus: 0.5,
    },
  },
  {
    id: "roots", no: "07", name: "Roots", height: 180, tone: "dark", product: "both",
    rig: {
      cy: 1.6, cz: 15.5, ty: 0.3, sx: 0.26, orbit: -0.18, parallax: 0.6,
      fr: 0.4, br: -0.3, leaves: 1, shafts: 1, pollen: 1, dust: 0.4, plinth: 0.65,
      bgTop: "#EFE6CF", bgBottom: "#C9CBAE", glow: "#FBE2A8", fog: "#DCD6BA", mote: "#F0C76E",
      key: "#FFD9A0", keyI: 3, fill: "#C9D8C2", rim: "#F2C27A", rimI: 24, bloom: 0.45,
    },
  },
  {
    id: "begin", no: "08", name: "Begin Your Ritual", height: 100, tone: "dark", product: "both",
    rig: {
      cy: 1.05, cz: 13.4, ty: -0.2, sx: 0, sy: 0.1, orbit: 0, drift: 0.32, parallax: 0.4,
      fx: -0.95, fr: 0.1, bx: 0.95, br: -0.1, leaves: 0, shafts: 0.4, pollen: 0, dust: 0.6, plinth: 1,
      bgTop: PALETTE.ivory as string, bgBottom: "#E6DAC4", glow: "#FBF4E6", fog: PALETTE.cream, mote: "#D9BE8A",
      key: "#FFEBD0", keyI: 2.6, rim: "#E4CB9A", rimI: 16, bloom: 0.3,
    },
  },
];

export const CHAPTER_INDEX = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, i])) as Record<ChapterId, number>;

/**
 * Blend window INTO chapter i, in timeline units before time i.
 * The previous chapter's copy unpins when `100 / height` of its section is left, so the scene
 * starts moving as the copy starts leaving, and arrives exactly as the new copy pins.
 */
export const blendWindow = (i: number) => Math.min(0.9, (100 / CHAPTERS[Math.max(0, i - 1)].height) * 0.95);
/** Fraction of chapter i during which its copy is pinned (its "beats" play here). */
export const pinnedSpan = (i: number) => Math.max(0.05, 1 - 100 / CHAPTERS[i].height);

/**
 * CHAPTER 04: THE SHIFT. Absolute timeline times (chapter units: 3.0 = Shift section top).
 *  1. ingredient forms dissolve into particles
 *  2. particles become a vortex that sweeps the Face Wash out left/back (scale, spin, depth)
 *  3. the grade shifts green -> violet (lights, fog, backdrop) with a touch of chromatic aberration
 *  4. the Body Wash emerges from the vortex centre, spins once and settles
 */
export const SHIFT = {
  dissolve: { at: 2.72, duration: 0.42 },
  swirlUp: { at: 2.78, duration: 0.42 },
  faceOut: { at: 2.98, duration: 0.42, x: -2.9, y: 0.4, z: -4.2, scale: 0.0, turns: 1.4 },
  grade: { at: 3.0, duration: 0.46 },
  aberration: { at: 3.04, peak: 3.24, end: 3.56, amount: 1 },
  bodyIn: { at: 3.22, duration: 0.4, fromY: -1.1, turns: 1 },
  swirlDown: { at: 3.46, duration: 0.5, to: 0.12 },
};

/** Colour-grade keys. In the Shift they follow SHIFT.grade rather than the camera blend. */
export const GRADE_KEYS = ["bgTop", "bgBottom", "glow", "fog", "mote", "key", "keyI", "fill", "fillI", "rim", "rimI", "env", "bloom"] as const;

/**
 * In-chapter beats, played across the pinned part of a chapter (0 = pin start, 1 = pin end).
 * Each entry tweens rig keys while that chapter's copy is on screen.
 */
export const BEATS: { chapter: ChapterId; from?: Partial<Rig>; to: Partial<Rig>; start?: number; end?: number; ease?: string }[] = [
  // Hero: the bottle settles a touch closer as the reader begins to scroll.
  { chapter: "awaken", to: { cz: 9.9, cy: 0.5 }, ease: "sine.inOut" },
  // The Label: a gentle ~35 degree orbit while the specular highlight sweeps across the print.
  { chapter: "label", to: { orbit: 0.3 }, ease: "sine.inOut" },
  { chapter: "label", from: { sweep: -1.2 }, to: { sweep: 1.2 }, start: 0.05, end: 0.95, ease: "none" },
  // The Science: the camera keeps pushing in while the ingredients are introduced.
  { chapter: "science", to: { cz: 8.5, ty: 0.2 }, ease: "sine.inOut" },
  // Immersion: heroic low angle rises slightly; the sweep crosses the Body Wash label.
  { chapter: "immersion", to: { cy: -0.4, orbit: -0.1 }, ease: "sine.inOut" },
  { chapter: "immersion", from: { sweep: -1.2 }, to: { sweep: 1.2 }, start: 0.1, end: 0.95, ease: "none" },
  // Roots: a slow, calm drift.
  { chapter: "roots", to: { orbit: -0.06, cy: 1.35 }, ease: "sine.inOut" },
];

/** Ingredient forms around the Face Wash (Science chapter), in bottle-local units. */
export const INGREDIENT_ORBIT = {
  radius: 1.62, // orbit radius around the bottle axis
  heights: [0.95, 0.55, -0.85], // y of each form (glycolic, lactic, salicylic)
  speed: 0.12, // orbit speed, radians/second
  activeScale: 1.18, // highlighted form scale
};

/** Scrub smoothing in seconds (ScrollTrigger). Lenis already smooths the scroll itself. */
export const SCRUB = 0.55;

/** Portrait (phone) framing: camera distance multiplier and vertical composition per chapter. */
export const PORTRAIT = {
  far: [1.7, 1.7, 1.75, 1.55, 1.75, 1.5, 1.4, 1.35],
  y: [0.1, -0.2, -0.2, -0.12, -0.27, 0.0, -0.2, -0.04],
  /** Products move closer together in portrait. */
  spread: 0.74,
};
/** Narrow landscape (tablet) pulls the camera back a little. */
export const TABLET_FAR = 1.15;
export const ZOOM = { min: 0.8, max: 1.5, step: 1.15 };

export type Tier = "mobile" | "tablet" | "desktop";
export interface TierConfig {
  dpr: number; segments: number; particles: number; petals: number; leaves: number;
  shadowMap: number; contactRes: number; envResolution: number; post: boolean; dof: boolean;
}
export const TIERS: Record<Tier, TierConfig> = {
  mobile: { dpr: 1.5, segments: 64, particles: 150, petals: 24, leaves: 18, shadowMap: 1024, contactRes: 256, envResolution: 128, post: false, dof: false },
  tablet: { dpr: 1.5, segments: 96, particles: 400, petals: 40, leaves: 28, shadowMap: 1024, contactRes: 512, envResolution: 256, post: true, dof: false },
  desktop: { dpr: 2, segments: 144, particles: 800, petals: 60, leaves: 40, shadowMap: 2048, contactRes: 1024, envResolution: 256, post: true, dof: true },
};
/** Below this FPS the PerformanceMonitor drops DOF, bloom and shadow maps, then DPR. */
export const MIN_FPS = 45;

export const detectTier = (): Tier => {
  if (typeof window === "undefined") return "desktop";
  if (matchMedia("(max-width: 767px)").matches) return "mobile";
  if (matchMedia("(max-width: 1199px), (pointer: coarse)").matches) return "tablet";
  return "desktop";
};

/** GLB pipeline: a product uses its GLB when `model3D` in products.json points at one. */
export const DECODERS = { draco: "/draco/", basis: "/basis/" };
/** Every product is normalised to this height in scene units. */
export const PRODUCT_HEIGHT = 3.5;
/** Floor height (bottle base). */
export const FLOOR_Y = -1.8;
/** Plinth height when fully raised (products are lifted by this much). */
export const PLINTH_H = 0.5;

/** Fresh rig in its opening state. Also used to reset before the timeline is rebuilt. */
export const initialRig = (): Rig => ({ ...BASE, ...CHAPTERS[0].rig });
/** The settled rig of chapter i (used by the static no-WebGL fallback for its colours). */
export const rigAt = (i: number): Rig => CHAPTERS.slice(1, i + 1).reduce<Rig>((r, c) => ({ ...r, ...c.rig }), initialRig());
