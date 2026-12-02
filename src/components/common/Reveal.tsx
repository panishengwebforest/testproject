"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap, reducedMotion } from "@/lib/animations";
export function Reveal({ children, className = "", stagger = false }: { children: ReactNode; className?: string; stagger?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(stagger ? Array.from(el.children) : el, { y: 36, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    return () => ctx.revert();
  }, [stagger]);
  return <div ref={ref} className={className}>{children}</div>;
}
