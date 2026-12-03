"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";

/**
 * The only place GSAP plugins are registered. Every module imports gsap from here, so Fast
 * Refresh and Strict Mode double-mounts never register twice.
 */
const g = globalThis as { __hhGsap?: boolean };
if (typeof window !== "undefined" && !g.__hhGsap) {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, MorphSVGPlugin);
  // Mobile URL-bar show/hide changes the viewport height; don't recalculate every trigger for it.
  ScrollTrigger.config({ ignoreMobileResize: true });
  /** House ease: a long, soft expo-like deceleration used for reveals. */
  CustomEase.create("silk", "0.16, 1, 0.3, 1");
  g.__hhGsap = true;
}

export const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, ScrollTrigger, SplitText, MorphSVGPlugin };
