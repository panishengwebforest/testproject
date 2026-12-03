"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, reducedMotion } from "@/lib/gsap";

const LEAF = "M50 8 C78 34 86 96 50 152 C14 96 22 34 50 8 Z";
const DROP = "M50 18 C58 40 84 74 84 104 C84 132 68 150 50 150 C32 150 16 132 16 104 C16 74 42 40 50 18 Z";
/** Face Wash silhouette: disc top, stem, collar, shoulder, body. */
const BOTTLE = "M37 6 H63 V13 H58 V19 H64 V41 H68 C74 41 77 45 77 51 V146 C77 152 73 156 67 156 H33 C27 156 23 152 23 146 V51 C23 45 26 41 32 41 H36 V19 H42 V13 H37 Z";

type LenisLike = { stop(): void; start(): void } | undefined;
const lenis = () => (window as { __lenis?: LenisLike }).__lenis;

/**
 * Prologue. A wordmark reveal with a hairline progress bar and a counter, while a leaf
 * becomes a drop and then the bottle. Holds until the 3D stage has rendered (no pop-in),
 * then lifts away and hands over to the hero.
 */
export function Preloader({ ready, onRevealed }: { ready: boolean; onRevealed: () => void }) {
  const root = useRef<HTMLDivElement>(null), path = useRef<SVGPathElement>(null), num = useRef<HTMLSpanElement>(null), bar = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);
  const state = useRef({ p: 0, intro: null as gsap.core.Timeline | null, readyAt: 0 });
  const cb = useRef(onRevealed);
  useEffect(() => { cb.current = onRevealed; });

  // Intro: lock scroll, reveal the wordmark, morph leaf -> drop, count to 90.
  useEffect(() => {
    const el = root.current; if (!el) return;
    document.documentElement.classList.add("is-loading");
    lenis()?.stop();
    const still = reducedMotion();
    const ctx = gsap.context(() => {
      const s = state.current;
      const set = () => { if (num.current) num.current.textContent = String(Math.round(s.p)).padStart(2, "0"); if (bar.current) bar.current.style.transform = `scaleX(${s.p / 100})`; };
      const tl = gsap.timeline();
      tl.from(".pl-word > span", { yPercent: 110, duration: 1.2, ease: "silk", stagger: 0.08 }, 0.1)
        .from(".pl-mark", { opacity: 0, scale: 0.92, duration: 1, ease: "silk" }, 0)
        .fromTo(".pl-stroke", { strokeDashoffset: 600 }, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" }, 0.1)
        .to(s, { p: 90, duration: still ? 0.4 : 2.4, ease: "power2.out", onUpdate: set }, 0)
        .to(path.current, { morphSVG: DROP, duration: 1.1, ease: "power3.inOut" } as gsap.TweenVars, 0.9);
      s.intro = tl;
    }, el);
    return () => { ctx.revert(); document.documentElement.classList.remove("is-loading"); };
  }, []);

  // Outro once the stage is ready AND the intro has had its moment.
  useEffect(() => {
    if (!ready || gone) return;
    const el = root.current, s = state.current; if (!el) return;
    const still = reducedMotion();
    const ctx = gsap.context(() => {
      const set = () => { if (num.current) num.current.textContent = String(Math.round(s.p)).padStart(2, "0"); if (bar.current) bar.current.style.transform = `scaleX(${s.p / 100})`; };
      const wait = Math.max(0, (s.intro?.duration() ?? 0) - (s.intro?.time() ?? 0)) * 0.6;
      const tl = gsap.timeline({ delay: wait });
      tl.to(s, { p: 100, duration: 0.6, ease: "power2.inOut", onUpdate: set })
        .to(path.current, { morphSVG: BOTTLE, duration: 0.9, ease: "power3.inOut" } as gsap.TweenVars, 0)
        .to(".pl-fill", { opacity: 1, duration: 0.6, ease: "power2.out" }, 0.55)
        .to(".pl-inner", { y: -24, opacity: 0, duration: 0.7, ease: "power2.in" }, 1.15)
        .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: still ? 0.3 : 1.15, ease: "expo.inOut" }, 1.35)
        .add(() => {
          document.documentElement.dataset.loaded = "1";
          document.documentElement.classList.remove("is-loading");
          lenis()?.start();
          // Hand over OUTSIDE this gsap.context: animations created in its callbacks would be
          // recorded by it and killed when the preloader unmounts (the hero intro would freeze).
          setTimeout(() => { cb.current(); dispatchEvent(new Event("hh:loaded")); }, 0);
        }, 1.55)
        .add(() => setGone(true));
    }, el);
    return () => ctx.revert();
  }, [ready, gone]);

  useEffect(() => () => { delete document.documentElement.dataset.loaded; }, []);
  if (gone) return null;
  return (
    <div ref={root} className="preloader" role="status" aria-live="polite" style={{ clipPath: "inset(0% 0% 0% 0%)" }}>
      <div className="pl-inner flex flex-col items-center">
        <svg className="pl-mark h-28 w-auto" viewBox="0 0 100 160" aria-hidden>
          <path ref={path} className="pl-stroke" d={LEAF} fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="600" strokeDashoffset="600" />
          <path className="pl-fill" d={BOTTLE} fill="currentColor" opacity="0" style={{ opacity: 0 }} />
        </svg>
        <p className="pl-word mt-8 overflow-hidden font-display text-3xl tracking-[0.02em] sm:text-4xl">
          <span className="inline-block">Harmely</span>{" "}<span className="inline-block italic">Harvest</span>
        </p>
        <p className="eyebrow mt-3 opacity-60">Nature meets skincare science</p>
      </div>
      <div className="absolute inset-x-6 bottom-8 flex items-end gap-6 sm:inset-x-10 sm:bottom-10">
        <span className="pl-track"><span ref={bar} className="pl-bar" /></span>
        <span className="font-display text-5xl font-light tabular-nums leading-none sm:text-6xl"><span ref={num}>00</span><span className="text-2xl">%</span></span>
      </div>
      <span className="sr-only">Loading the HARMELY HARVEST experience</span>
    </div>
  );
}
