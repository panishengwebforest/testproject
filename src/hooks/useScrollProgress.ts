"use client";
import { useEffect, useRef, type RefObject } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { SCRUB } from "@/lib/scene-config";

export interface ScrollUpdate {
  /** Smoothed progress through the whole journey, 0..1. */
  progress: number;
  /** Timeline time in chapters: `i` = chapter i's section top at the viewport top. */
  time: number;
}

/**
 * Maps scroll position to chapter time with one scrubbed ScrollTrigger.
 *
 * A proxy value is scrubbed 0..1 across the journey (ScrollTrigger handles smoothing, resize and
 * refresh). Chapter boundaries are measured from the real DOM, so section heights can change
 * per breakpoint without touching the animation.
 */
export function useScrollProgress(root: RefObject<HTMLElement | null>, onUpdate: (u: ScrollUpdate) => void, still: boolean) {
  const cb = useRef(onUpdate);
  useEffect(() => { cb.current = onUpdate; });

  useEffect(() => {
    const el = root.current; if (!el) return;
    const sections = [...el.querySelectorAll<HTMLElement>("[data-scene]")];
    const proxy = { p: 0 };
    let tops: number[] = [];
    let st: ScrollTrigger | undefined;

    const measure = () => { tops = sections.map((s) => s.getBoundingClientRect().top + scrollY); };
    const emit = () => {
      if (!st || !tops.length) return;
      const y = st.start + proxy.p * (st.end - st.start);
      let t = 0;
      for (let i = 0; i < tops.length; i++) {
        if (y < tops[i]) break;
        const next = tops[i + 1];
        t = next === undefined ? i : i + Math.min(1, (y - tops[i]) / Math.max(1, next - tops[i]));
      }
      cb.current({ progress: proxy.p, time: t });
    };

    const ctx = gsap.context(() => {
      const tween = gsap.to(proxy, {
        p: 1, ease: "none", onUpdate: emit,
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: still ? true : SCRUB, invalidateOnRefresh: true, onRefresh: () => { measure(); emit(); } },
      });
      st = tween.scrollTrigger;
    }, el);
    measure();
    // On reload or deep link mid-page, start where the reader is instead of sweeping through every chapter.
    const settle = requestAnimationFrame(() => {
      const smoothing = still ? null : st?.getTween();
      if (smoothing && typeof smoothing.progress === "function") smoothing.progress(1);
      proxy.p = st?.progress ?? 0; emit();
    });
    // Images and fonts change section heights after first paint.
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(el);
    return () => { cancelAnimationFrame(settle); ro.disconnect(); ctx.revert(); st = undefined; };
  }, [root, still]);
}
