"use client";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { Ingredient } from "@/types/product";

export function ProductHotspots({ items, active, onSelect }: { items: Ingredient[]; active: number | null; onSelect: (i: number) => void }) {
  const half = useThree((s) => s.viewport.width / 2);
  const x = Math.min(0.95, half - 0.3);
  return items.map((it, i) => (
    <Html key={it.name} center zIndexRange={[20, 10]} position={[(i % 2 ? 1 : -1) * x, 0.85 - i * (2 / Math.max(1, items.length - 1)), 0.3]}>
      <button type="button" aria-label={`Show ${it.name}`} aria-pressed={active === i} onClick={() => onSelect(i)} className={`hotspot ${active === i ? "is-active" : ""}`}>
        <span aria-hidden>+</span>
      </button>
    </Html>
  ));
}
