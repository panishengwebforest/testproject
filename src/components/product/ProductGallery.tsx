"use client";
import Image from "next/image";
import { useState } from "react";
import { Box } from "lucide-react";
import type { Product } from "@/types/product";
import { Product3DViewer } from "@/components/3d/Product3DViewer";
export function ProductGallery({ product: p }: { product: Product }) {
  const [view, setView] = useState(-1), [zoom, setZoom] = useState(false), [origin, setOrigin] = useState("50% 50%");
  const [active, setActive] = useState<number | null>(null);
  const item = active != null ? p.ingredients[active] : null;
  return (
    <div className="lg:sticky lg:top-24">
      <div className="stage relative aspect-[4/5] overflow-hidden rounded-3xl sm:aspect-square">
        {view < 0 ? <>
          <Product3DViewer product={p} hotspots controls active={active} onSelect={(i) => setActive(active === i ? null : i)} className="h-full" />
          {item && <div role="status" className="absolute inset-x-4 bottom-4 z-40 rounded-2xl bg-ivory/95 p-4 text-sm"><p className="font-bold">{item.name}{item.amount && ` ${item.amount}`}</p><p className="mt-1">{item.description}</p></div>}
        </> : <button type="button" aria-label={zoom ? "Zoom out" : "Zoom in"} onClick={() => setZoom(!zoom)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }} className={`absolute inset-0 bg-white ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}>
          <Image src={p.images[view]} alt={`${p.name}, image ${view + 1}`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain transition-transform duration-300" style={{ transform: zoom ? "scale(2)" : "none", transformOrigin: origin }} />
        </button>}
      </div>
      {p.images.length > 0 && <div className="mt-4 flex gap-3 overflow-x-auto p-1">
        <button type="button" aria-label="3D view" aria-pressed={view < 0} onClick={() => setView(-1)} className={`grid size-18 shrink-0 place-items-center rounded-xl bg-cream ${view < 0 ? "ring-2 ring-forest" : ""}`}><Box size={22} /></button>
        {p.images.map((src, i) => <button type="button" key={src} aria-label={`Image ${i + 1}`} aria-pressed={view === i} onClick={() => { setView(i); setZoom(false); }} className={`relative size-18 shrink-0 overflow-hidden rounded-xl ${view === i ? "ring-2 ring-forest" : ""}`}><Image src={src} alt="" fill sizes="72px" className="object-cover" /></button>)}
      </div>}
    </div>
  );
}
