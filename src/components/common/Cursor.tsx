"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { CURSOR_EVENT } from "@/lib/cursor";

/**
 * Custom cursor: a small dot plus a lagging ring. The ring grows over interactive elements and
 * shows a word ("Drag", "View", "Open") over products and hotspots. Fine pointers only.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [hot, setHot] = useState(false);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    return () => document.documentElement.classList.remove("has-cursor");
  }, []);

  useEffect(() => {
    if (!on || !dot.current || !ring.current) return;
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3" }), dy = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3" });
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(ring.current, "y", { duration: 0.5, ease: "power3" });
    let canvasLabel: string | null = null;
    const move = (e: PointerEvent) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const t = e.target as Element | null;
      const el = t?.closest?.("a, button, [role=button], input, select, textarea, label, [data-cursor]") as HTMLElement | null;
      setHot(!!el);
      setLabel(el?.dataset.cursor ?? canvasLabel);
    };
    const fromScene = (e: Event) => { canvasLabel = (e as CustomEvent<string | null>).detail; setLabel(canvasLabel); };
    const leave = () => { gsap.to([dot.current, ring.current], { opacity: 0, duration: 0.3 }); };
    const enter = () => { gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3 }); };
    addEventListener("pointermove", move, { passive: true });
    addEventListener(CURSOR_EVENT, fromScene);
    document.addEventListener("pointerleave", leave); document.addEventListener("pointerenter", enter);
    return () => {
      removeEventListener("pointermove", move); removeEventListener(CURSOR_EVENT, fromScene);
      document.removeEventListener("pointerleave", leave); document.removeEventListener("pointerenter", enter);
    };
  }, [on]);

  if (!on) return null;
  return (
    <>
      <div ref={ring} className={`cursor-ring ${hot ? "is-hot" : ""} ${label ? "has-label" : ""}`} aria-hidden><span>{label}</span></div>
      <div ref={dot} className={`cursor-dot ${label ? "is-hidden" : ""}`} aria-hidden />
    </>
  );
}
