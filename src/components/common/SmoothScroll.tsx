"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, reducedMotion, ScrollTrigger } from "@/lib/gsap";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker and feeding ScrollTrigger, so the master
 * timeline, copy reveals and the scroll position are always in lock-step. Disabled for
 * prefers-reduced-motion and on touch devices (native momentum scrolling is better there).
 */
export function SmoothScroll() {
  const path = usePathname();
  useEffect(() => {
    if (reducedMotion() || matchMedia("(pointer: coarse)").matches) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: { offset: 0 }, autoRaf: false });
    const raf = (t: number) => lenis.raf(t * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const w = window as { __lenis?: Lenis };
    w.__lenis = lenis;
    if (document.documentElement.classList.contains("is-loading")) lenis.stop();
    return () => { gsap.ticker.remove(raf); lenis.destroy(); delete w.__lenis; };
  }, []);
  // New route: jump to the top immediately (no smooth sweep through the previous page).
  useEffect(() => { (window as { __lenis?: Lenis }).__lenis?.scrollTo(0, { immediate: true }); }, [path]);
  return null;
}
