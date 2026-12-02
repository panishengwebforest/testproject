"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Product } from "@/types/product";
import type { Control } from "./ProductScene";
import { ScrollTrigger, reducedMotion } from "@/lib/animations";
import { Loader } from "@/components/common/Loader";

const ProductScene = dynamic(() => import("./ProductScene"), { ssr: false, loading: () => <Loader /> });

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
export const hasWebGL = () => { try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } };

export function ProductFallback({ product }: { product: Product }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-4 p-8">
      {product.fallbackImage
        ? <div className="relative h-full w-full max-w-72"><Image src={product.fallbackImage} alt={product.name} fill sizes="300px" className="rounded-3xl bg-white object-contain" /></div>
        : <p className="text-center text-sm opacity-70">{product.name}: packaging image coming soon</p>}
    </div>
  );
}

interface Props { product: Product; className?: string; scrollDriven?: boolean; hotspots?: boolean; controls?: boolean; active?: number | null; onSelect?: (i: number) => void }
const noop = () => {};

export function Product3DViewer({ product, className = "", scrollDriven = false, hotspots = false, controls = false, active = null, onSelect = noop }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const control = useRef<Control>({ drag: 0, dragging: false, zoom: 1, scroll: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const [state, setState] = useState<"idle" | "on" | "failed">("idle");
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [env, setEnv] = useState({ still: false, low: false });

  useEffect(() => {
    const el = wrap.current!;
    setEnv({ still: reducedMotion(), low: matchMedia("(max-width: 768px), (pointer: coarse)").matches });
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (e.isIntersecting) setState((s) => (s === "idle" ? (hasWebGL() ? "on" : "failed") : s));
    }, { rootMargin: "120px" });
    io.observe(el);
    const st = scrollDriven && !reducedMotion()
      ? ScrollTrigger.create({ trigger: el, start: "center center", end: "bottom top", onUpdate: (s) => { control.current.scroll = s.progress; } }) : null;
    return () => { io.disconnect(); st?.kill(); };
  }, [scrollDriven]);

  const zoom = (f: number) => { control.current.zoom = Math.min(1.9, Math.max(0.8, control.current.zoom * f)); };
  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest("button")) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    wrap.current?.setPointerCapture(e.pointerId); control.current.dragging = true;
  };
  const move = (e: PointerEvent) => {
    const m = pointers.current, prev = m.get(e.pointerId);
    if (!prev) return;
    const other = [...m].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y), d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0) zoom(d1 / d0);
    } else control.current.drag += (e.clientX - prev.x) * 0.011;
    m.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const up = (e: PointerEvent) => { pointers.current.delete(e.pointerId); if (!pointers.current.size) control.current.dragging = false; };
  const key = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowLeft") control.current.drag -= 0.35; else if (e.key === "ArrowRight") control.current.drag += 0.35;
    else if (e.key === "+" || e.key === "=") zoom(1.15); else if (e.key === "-") zoom(1 / 1.15); else return;
    e.preventDefault();
  };
  const fail = useCallback(() => setState("failed"), []);
  const onReady = useCallback(() => setReady(true), []);
  const fallback = <ProductFallback product={product} />;

  return (
    <div ref={wrap} role="group" tabIndex={0} aria-label={`Interactive 3D view of ${product.name}. Drag or use arrow keys to rotate, plus and minus to zoom.`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} data-ready={ready}
      className={`viewer relative cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}>
      {state === "failed" ? fallback : (
        <>
          {!ready && <Loader />}
          {state === "on" && <Boundary fallback={fallback}><ProductScene product={product} control={control} still={env.still} low={env.low} hotspots={hotspots} active={active} onSelect={onSelect} visible={visible} onLost={fail} onReady={onReady} /></Boundary>}
        </>
      )}
      {state !== "failed" && product.modelNote && <p className="pointer-events-none absolute inset-x-0 bottom-3 z-30 text-center text-xs opacity-80">{product.modelNote}</p>}
      {controls && state === "on" && (
        <div className="absolute right-3 top-3 z-30 flex flex-col gap-2">
          <button type="button" className="icon-btn bg-white/90 text-forest" aria-label="Zoom in" onClick={() => zoom(1.2)}><Plus size={18} /></button>
          <button type="button" className="icon-btn bg-white/90 text-forest" aria-label="Zoom out" onClick={() => zoom(1 / 1.2)}><Minus size={18} /></button>
          <button type="button" className="icon-btn bg-white/90 text-forest" aria-label="Reset view" onClick={() => { control.current.zoom = 1; control.current.drag = 0; }}><RotateCcw size={16} /></button>
        </div>
      )}
    </div>
  );
}
