"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import { CHAPTERS, initialRig, ZOOM, type Chapter, type Rig, type Tier } from "@/lib/scene-config";

/** Pointer/zoom input, written by UI and read by the scene every frame. Never React state. */
export interface Interaction {
  face: number; body: number; // extra yaw from dragging, radians
  zoom: number;
  intro: number; // 0..1 entrance after the preloader
  dragging: boolean;
  px: number; py: number; // pointer position, -1..1 (mouse parallax)
  hover: "face" | "body" | null; // product under the pointer
}

export type Status = "load" | "on" | "ready" | "failed";
/**
 * Quality level chosen by the PerformanceMonitor:
 * 2 = full (post + DOF + shadow map), 1 = no DOF / no shadow map, 0 = no post-processing.
 */
export type Quality = 0 | 1 | 2;

/** Discrete, low-frequency state. Changing it re-renders only components that select it. */
export interface SceneState {
  status: Status;
  activeScene: number;
  activeIngredient: number;
  selected: string | null; // product id focused in The Pair
  note: { productId: string; index: number } | null; // open ingredient panel
  tier: Tier;
  quality: Quality;
  still: boolean; // prefers-reduced-motion
  visible: boolean; // journey on screen; the canvas stops rendering otherwise
}

export interface SceneStore {
  /** Frame data. Mutated by the master timeline and read in useFrame. */
  readonly rig: Rig;
  readonly input: Interaction;
  readonly scroll: { progress: number; time: number };
  get(): SceneState;
  set(patch: Partial<SceneState>): void;
  subscribe(fn: () => void): () => void;
  setScene(i: number): void;
  zoom(factor: number): void;
  resetView(): void;
}

export function createSceneStore(): SceneStore {
  let state: SceneState = { status: "load", activeScene: 0, activeIngredient: 0, selected: null, note: null, tier: "desktop", quality: 2, still: false, visible: true };
  const subs = new Set<() => void>();
  const input: Interaction = { face: 0, body: 0, zoom: 1, intro: 0, dragging: false, px: 0, py: 0, hover: null };
  const store: SceneStore = {
    rig: initialRig(),
    input,
    scroll: { progress: 0, time: 0 },
    get: () => state,
    set(patch) {
      let changed = false;
      for (const k in patch) if (!Object.is(patch[k as keyof SceneState], state[k as keyof SceneState])) { changed = true; break; }
      if (!changed) return;
      state = { ...state, ...patch };
      subs.forEach((f) => f());
    },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); }; },
    setScene(i) {
      if (i === state.activeScene) return;
      // Leaving a chapter closes its panel and returns the products to their choreographed pose.
      store.resetView();
      store.set({ activeScene: i, note: null, selected: null });
    },
    zoom(f) { input.zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, input.zoom * f)); },
    resetView() { input.zoom = 1; input.face = 0; input.body = 0; },
  };
  return store;
}

export const SceneContext = createContext<SceneStore | null>(null);

export function useSceneStore(): SceneStore {
  const s = useContext(SceneContext);
  if (!s) throw new Error("useSceneStore must be used inside <SceneContext.Provider>");
  return s;
}

/** Subscribe to one slice of scene state. Return primitives or stable references from `select`. */
export function useProductScene<T>(select: (s: SceneState) => T): T {
  const store = useSceneStore();
  return useSyncExternalStore(store.subscribe, () => select(store.get()), () => select(store.get()));
}

export const chapterOf = (s: SceneState): Chapter => CHAPTERS[s.activeScene];
