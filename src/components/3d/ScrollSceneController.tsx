"use client";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { BEATS, blendWindow, CHAPTER_INDEX, CHAPTERS, GRADE_KEYS, initialRig, pinnedSpan, SHIFT, type Rig } from "@/lib/scene-config";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import { useScrollProgress, type ScrollUpdate } from "@/hooks/useScrollProgress";

const pick = (o: Partial<Rig>, keys: readonly string[], keep: boolean) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k) === keep)) as Partial<Rig>;

/**
 * Builds the ONE master timeline for the homepage. It tweens the shared rig; its playhead is
 * set from the scrubbed scroll position. Camera, products, lights, grade and effects all read the
 * rig, so there are no independent animations that can drift or fight each other.
 */
export function buildMasterTimeline(rig: Rig) {
  Object.assign(rig, initialRig()); // rebuilds (Strict Mode, Fast Refresh) start from the opening state
  const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
  CHAPTERS.forEach((c, i) => tl.addLabel(c.id, i));

  // 1) Chapter blends: each chapter's pose arrives exactly as its copy pins.
  CHAPTERS.forEach((c, i) => {
    if (!i) return;
    const w = blendWindow(i), ease = c.ease ?? "power2.inOut";
    if (c.id === "shift") tl.to(rig, { ...pick(c.rig, GRADE_KEYS, false), duration: w, ease }, i - w);
    else tl.to(rig, { ...c.rig, duration: w, ease }, i - w);
  });

  // 2) In-chapter beats while each chapter's copy is pinned.
  BEATS.forEach((b) => {
    const i = CHAPTER_INDEX[b.chapter], span = pinnedSpan(i), s = i + span * (b.start ?? 0), d = span * ((b.end ?? 1) - (b.start ?? 0));
    if (b.from) tl.set(rig, b.from, s);
    tl.to(rig, { ...b.to, duration: d, ease: b.ease ?? "sine.inOut" }, s);
  });

  // 3) Chapter 04, The Shift: dissolve -> vortex -> grade -> emergence.
  const S = SHIFT, shift = CHAPTERS[CHAPTER_INDEX.shift];
  tl.to(rig, { dissolve: 1, duration: S.dissolve.duration, ease: "power1.in" }, S.dissolve.at)
    .to(rig, { swirl: 1, duration: S.swirlUp.duration, ease: "power2.in" }, S.swirlUp.at)
    .to(rig, { fx: S.faceOut.x, fy: S.faceOut.y, fz: S.faceOut.z, fs: S.faceOut.scale, fspin: S.faceOut.turns, duration: S.faceOut.duration, ease: "power2.in" }, S.faceOut.at)
    .to(rig, { ...pick(shift.rig, GRADE_KEYS, true), duration: S.grade.duration, ease: "sine.inOut" }, S.grade.at)
    .to(rig, { ca: S.aberration.amount, duration: S.aberration.peak - S.aberration.at, ease: "power2.in" }, S.aberration.at)
    .to(rig, { ca: 0, duration: S.aberration.end - S.aberration.peak, ease: "power2.out" }, S.aberration.peak)
    .to(rig, { cz: 10.1, duration: 0.6, ease: "none" }, 3.0)
    .set(rig, { by: S.bodyIn.fromY, bspin: S.bodyIn.turns }, S.bodyIn.at - 0.01)
    .to(rig, { bs: 1, by: 0, bspin: 0, duration: S.bodyIn.duration, ease: "expo.out" }, S.bodyIn.at)
    .to(rig, { swirl: S.swirlDown.to, duration: S.swirlDown.duration, ease: "power2.out" }, S.swirlDown.at)
    .to(rig, { ghost: 0, duration: 0.06, ease: "none" }, S.faceOut.at + S.faceOut.duration);

  // Run through once so every tween records its start values from the clean opening state;
  // after that any playhead jump (deep link, fast scroll, reverse) lands on the same pose.
  tl.progress(1, true).progress(0, true);
  return tl;
}

/** Which chapter's copy owns the screen at time t (switches when the next copy is half in). */
function chapterAt(t: number) {
  const i = Math.min(CHAPTERS.length - 1, Math.floor(t)), p = pinnedSpan(i);
  return t - i > p + (1 - p) * 0.5 ? Math.min(CHAPTERS.length - 1, i + 1) : i;
}

export function ScrollSceneController({ root, stage }: { root: RefObject<HTMLElement | null>; stage: RefObject<HTMLElement | null> }) {
  const store = useSceneStore();
  const still = useProductScene((s) => s.still);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // Colour grade lives in CSS (behind the transparent canvas): written straight to the DOM.
  const paint = useCallback(() => {
    const el = stage.current, r = root.current, k = store.rig; if (!el) return;
    el.style.setProperty("--bg-top", k.bgTop); el.style.setProperty("--bg-bottom", k.bgBottom); el.style.setProperty("--glow", k.glow);
    el.style.setProperty("--hero", String(k.heroText));
    el.style.setProperty("--glow-x", `${50 + k.sx * 100}%`);
    r?.style.setProperty("--journey", String(store.scroll.progress));
  }, [store, stage, root]);

  useEffect(() => {
    const t = buildMasterTimeline(store.rig);
    tl.current = t;
    t.time(store.scroll.time);
    paint();
    return () => { t.kill(); tl.current = null; };
  }, [store, paint]);

  const onUpdate = useCallback(({ progress, time }: ScrollUpdate) => {
    const t = still ? Math.round(time) : time;
    store.scroll.progress = progress; store.scroll.time = t;
    tl.current?.time(t);
    paint();
    const scene = chapterAt(time);
    store.setScene(scene);
    document.documentElement.dataset.tone = CHAPTERS[scene].tone;
    const sci = CHAPTER_INDEX.science, w = Math.min(1, Math.max(0, (time - sci) / pinnedSpan(sci)));
    store.set({ activeIngredient: Math.min(2, Math.floor(w * 3)) });
  }, [store, still, paint]);
  useScrollProgress(root, onUpdate, still);
  useEffect(() => () => { delete document.documentElement.dataset.tone; }, []);

  // Copy choreography: masked line reveals per chapter, played when the chapter becomes active
  // and reversed when it leaves. Separate from the 3D timeline on purpose.
  useEffect(() => {
    const el = root.current; if (!el) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onToggle: (s) => store.set({ visible: s.isActive }) });
      if (still) return;
      const sections = [...el.querySelectorAll<HTMLElement>("[data-scene]")];
      const loaded = () => document.documentElement.dataset.loaded === "1";
      const states: { active: boolean; anims: Map<Element, gsap.core.Animation> }[] = [];
      sections.forEach((sec) => {
        const state = { active: false, anims: new Map<Element, gsap.core.Animation>() };
        states.push(state);
        const run = () => state.anims.forEach((a) => (state.active && loaded() ? a.timeScale(1).play() : a.timeScale(2.2).reverse()));
        const id = sec.dataset.scene;
        const splits = [...sec.querySelectorAll("[data-split]"), ...document.querySelectorAll(`[data-split][data-for="${id}"]`)];
        splits.forEach((node, j) => {
          SplitText.create(node, {
            type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
            onSplit(self) {
              const a = gsap.fromTo(self.lines, { yPercent: 108 }, { yPercent: 0, duration: 1.25, ease: "silk", stagger: 0.1, delay: j * 0.12, paused: true });
              a.progress(state.active && loaded() ? 1 : 0);
              state.anims.set(node, a);
              return a;
            },
          });
        });
        sec.querySelectorAll("[data-fade]").forEach((node, j) => {
          state.anims.set(node, gsap.fromTo(node, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1, ease: "silk", delay: 0.3 + j * 0.08, paused: true }));
        });
        ScrollTrigger.create({ trigger: sec, start: "top 62%", end: "bottom 38%", onToggle: (s) => { state.active = s.isActive; run(); } });
        (sec as HTMLElement & { __run?: () => void }).__run = run;
      });
      // The preloader holds every reveal until the stage is ready, then plays the active chapter.
      const onLoaded = () => sections.forEach((s) => (s as HTMLElement & { __run?: () => void }).__run?.());
      addEventListener("hh:loaded", onLoaded);
      return () => removeEventListener("hh:loaded", onLoaded);
    }, el);
    return () => ctx.revert();
  }, [root, store, still]);

  return null;
}
