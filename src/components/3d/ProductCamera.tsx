"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PORTRAIT, TABLET_FAR } from "@/lib/scene-config";
import { useSceneStore } from "@/hooks/useProductScene";

const damp = THREE.MathUtils.damp;

/**
 * The only code that moves the camera.
 *
 * The master timeline animates the rig (position, target, orbit, fov, composition shift). This
 * component layers responsive framing, mouse parallax, an idle drift and the user's zoom on
 * top, then follows the result with a damped spring so motion feels weighty, not mechanical.
 * The composition shift uses a view offset, so product and copy separate without moving the
 * product in world space.
 */
export function ProductCamera() {
  const store = useSceneStore();
  const s = useRef({ far: 0, y: 0, px: 0, py: 0, t: 0, init: false });
  const want = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), cur: new THREE.Vector3(), look: new THREE.Vector3() }), []);

  useFrame(({ camera, size }, raw) => {
    const dt = Math.min(raw, 0.05), k = store.rig, inp = store.input, { activeScene: i, still } = store.get();
    const f = s.current, cam = camera as THREE.PerspectiveCamera;
    const portrait = size.width < size.height;
    const far = portrait ? PORTRAIT.far[i] : size.width / size.height < 1.4 ? TABLET_FAR : 1;
    const lam = still ? 60 : 2.6;
    f.far = f.far ? damp(f.far, far, lam, dt) : far;
    f.y = damp(f.y, portrait ? PORTRAIT.y[i] : 0, lam, dt);
    f.px = damp(f.px, still ? 0 : inp.px, 1.4, dt); f.py = damp(f.py, still ? 0 : inp.py, 1.4, dt);
    if (!still) f.t += dt;

    // Orbit around the target: choreographed angle + slow idle drift (final chapter) + parallax.
    const yaw = k.orbit + Math.sin(f.t * 0.11) * k.drift + f.px * 0.07 * k.parallax;
    const dist = (k.cz * f.far) / inp.zoom, rise = k.cy - k.ty + f.py * -0.25 * k.parallax;
    want.target.set(k.tx, k.ty, k.tz);
    want.pos.set(k.tx + Math.sin(yaw) * dist + k.cx, k.ty + rise * f.far * (portrait ? 0.8 : 1), k.tz + Math.cos(yaw) * dist);
    // Entrance: the camera settles in from slightly closer and lower while the bottle rises.
    const intro = 1 - inp.intro;
    want.pos.y -= intro * 0.6; want.pos.z -= intro * 0.8;

    if (!f.init) { want.cur.copy(want.pos); want.look.copy(want.target); f.init = true; }
    const l = still ? 60 : 2.8; // lower = longer, softer glide
    want.cur.set(damp(want.cur.x, want.pos.x, l, dt), damp(want.cur.y, want.pos.y, l, dt), damp(want.cur.z, want.pos.z, l, dt));
    want.look.set(damp(want.look.x, want.target.x, l, dt), damp(want.look.y, want.target.y, l, dt), damp(want.look.z, want.target.z, l, dt));
    cam.position.copy(want.cur);
    cam.lookAt(want.look);
    if (Math.abs(cam.fov - k.fov) > 0.001) { cam.fov = k.fov; cam.updateProjectionMatrix(); }
    const sx = portrait ? 0 : k.sx, sy = portrait ? f.y : k.sy;
    cam.setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height);
  });
  return null;
}
