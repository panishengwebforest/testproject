"use client";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";

type V = "solid" | "outline" | "light" | "ghost";
const styles: Record<V, string> = {
  solid: "bg-forest text-ivory hover:bg-ink",
  outline: "border border-current/35 hover:border-current",
  light: "bg-ivory text-forest hover:bg-white",
  ghost: "border border-ivory/40 text-ivory hover:border-ivory",
};
interface P { children: ReactNode; variant?: V; href?: string; onClick?: () => void; disabled?: boolean; type?: "button" | "submit"; className?: string; magnetic?: boolean }

/** Pulls the element (and, less, its label) toward the pointer while hovered. Fine pointers only. */
function useMagnetic<T extends HTMLElement>(on: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const label = el.querySelector<HTMLElement>(".btn-label");
    const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" }), y = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const lx = label && gsap.quickTo(label, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" }), ly = label && gsap.quickTo(label, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
      x(mx * 0.22); y(my * 0.3); lx?.(mx * 0.1); ly?.(my * 0.12);
    };
    const leave = () => { x(0); y(0); lx?.(0); ly?.(0); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [on]);
  return ref;
}

export function Button({ children, variant = "solid", href, onClick, disabled, type = "button", className = "", magnetic = true }: P) {
  const cls = `btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-[0.8rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`;
  const mag = useMagnetic<HTMLElement>(magnetic && !disabled);
  const inner = <span className="btn-label inline-flex items-center gap-2">{children}</span>;
  if (!href) return <button ref={mag as React.RefObject<HTMLButtonElement>} type={type} onClick={onClick} disabled={disabled} className={cls}>{inner}</button>;
  return href.startsWith("http")
    ? <a ref={mag as React.RefObject<HTMLAnchorElement>} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
    : <Link ref={mag as React.RefObject<HTMLAnchorElement>} href={href} className={cls}>{inner}</Link>;
}
