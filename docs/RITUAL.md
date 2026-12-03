# The Ritual: homepage 3D story

How the homepage works and how to change it. Everything visual lives in a few files:

| What | Where |
| --- | --- |
| Every camera shot, product pose, light, colour grade and effect, per chapter | `src/lib/scene-config.ts` |
| Brand palette (TS) | `src/lib/palette.ts` |
| Brand palette (CSS) and all UI styling | `src/app/globals.css` (`@theme` block at the top) |
| Chapter copy and layout | `src/components/storytelling/Chapters.tsx` |
| Hero headline ("Skin, Harvested.") | `HeroTitle` in `src/components/3d/PersistentProductScene.tsx` |
| Bottles (geometry and materials) | `src/components/3d/FaceWash3D.tsx`, `BodyWash3D.tsx`, `bottleKit.ts` |
| Ingredient forms (crystal, milk orb, willow) | `src/components/3d/IngredientElements.tsx` |
| Floor, particles, petals, leaves, light shafts, plinth | `src/components/3d/Environment.tsx` |
| Fonts | `src/app/layout.tsx` (Cormorant Garamond + Manrope via `next/font`) |

Product names, prices, sizes, ingredients and marketplace links always come from
`src/data/products.json`. The story never hard-codes them.

## How it fits together

- **One canvas.** It is mounted once in a sticky full-screen stage. Back to front, the stage is: CSS colour grade, hero headline, transparent WebGL canvas, grain and vignette. Because the canvas is transparent, the bottle can stand in front of the HTML headline.
- **One rig.** `Rig` in `scene-config.ts` is a flat object holding the camera, both products, lights, colours and effects.
- **One timeline.** `ScrollSceneController` builds a single GSAP timeline that tweens the rig. Scroll (Lenis, then ScrollTrigger) sets its playhead. Every 3D component reads the rig each frame. There are no per-frame React state updates.
- **Timeline time is in chapters.** Time `3.0` means the Shift section's top has reached the top of the viewport. While a chapter's copy is pinned, its in-chapter *beats* play. As the copy leaves, the rig blends into the next chapter's pose.

## Common changes

**Change a camera shot or a product pose.** Edit that chapter's `rig` in `CHAPTERS`. Keys you leave out keep the previous chapter's value. Useful keys:

- `cz`: camera distance. `cy`: camera height. `ty`: look-at height. `fov`: field of view.
- `sx`: product left/right on screen. -0.2 puts the product on the left, +0.2 on the right.
- `orbit`: camera yaw in radians.
- `fx`, `fr`, `fs`: Face Wash position, yaw and scale. `bx`, `br`, `bs`: the same for the Body Wash.

**Change chapter colours.**

- Backdrop: `bgTop`, `bgBottom`, `glow`.
- Particles: `mote`.
- Lights: `key`, `fill`, `rim`, plus their `…I` intensities.

They are all CSS colour strings and blend automatically between chapters.

**Change chapter length.** Set `height` (in svh) on the chapter. Blend windows and beats rescale automatically.

**Change in-chapter motion** (label sweep, science push-in, orbits). Edit `BEATS`.

**Retime the Face → Body transition.** Edit `SHIFT`. It holds absolute timeline times for: dissolve, vortex, face exit, colour grade, chromatic aberration, body emergence.

**Phone framing.** Edit `PORTRAIT.far` (distance multiplier) and `PORTRAIT.y` (+ moves the product down), one value per chapter.

**Change copy.** Edit `Chapters.tsx`. Elements marked `data-split` get the masked line reveal; elements marked `data-fade` fade up.

**Change brand colours.** Edit both `palette.ts` and the `@theme` block in `globals.css`.

## Using real GLB models

Set `"model3D": "/models/face-wash.glb"` (or `body-wash.glb`) in `products.json`. The loader already supports Draco, Meshopt and KTX2, normalises the height, and falls back to the procedural bottle if the file fails. To compress source files, run `npm run models:optimize`; it reads from `public/models/src/`.

## Performance and quality

- **GPU benchmark.** During the preloader, the scene renders about one second at full quality and picks a level:
  - 2: depth of field + bloom + soft shadows
  - 1: no depth of field
  - 0: no post-processing or shadow map, half the particles
- **Safety net.** The drei `PerformanceMonitor` keeps stepping down at runtime below 45 fps, then lowers resolution. If the scene is still too slow at the lowest settings, it falls back to the static version.
- **Phones.** No post-processing, DPR at most 1.5, 150 particles. Tablets get 400 particles and desktop gets 800.
- **Fallbacks.** Reduced motion gives static chapter compositions with the same content. With no WebGL, each chapter shows the product photos over its own colour grade, with CSS scroll parallax.
- **QA helpers.**
  - `/?debug3d` exposes `window.__hh3d` and logs the benchmark result.
  - Adding `&pinq` turns off automatic quality changes while profiling.
