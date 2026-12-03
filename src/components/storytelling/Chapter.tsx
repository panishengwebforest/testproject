"use client";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Product } from "@/types/product";
import { CHAPTER_INDEX, CHAPTERS, rigAt, type ChapterId } from "@/lib/scene-config";
import { useProductScene } from "@/hooks/useProductScene";

/** Props every chapter receives. */
export interface StoryProps { face: Product; body: Product }

const CUTOUT: Record<string, string> = { "face-wash": "/images/products/face-wash/pack-cutout.webp", "body-wash": "/images/products/body-wash/bottle-cutout.webp" };

export const useSceneFailed = () => useProductScene((s) => s.status === "failed");

/** Without WebGL each chapter paints its own grade: same colours, no 3D. */
export function flatBackground(i: number) {
  const k = rigAt(i);
  return `radial-gradient(40% 50% at 50% 42%, ${k.glow} 0%, transparent 100%), linear-gradient(180deg, ${k.bgTop} 0%, ${k.bgTop} 55%, ${k.bgBottom} 100%)`;
}

/** Product photo cutouts shown in place of the 3D scene when WebGL is unavailable (CSS parallax). */
export function FallbackPack({ products, side = "right" }: { products: Product[]; side?: "left" | "right" | "center" }) {
  const pos = side === "center" ? "lg:inset-x-[25%]" : side === "left" ? "lg:right-1/2" : "lg:left-1/2";
  return (
    <div aria-hidden className={`fallback-pack absolute inset-x-0 top-[12svh] flex h-[44svh] items-end justify-center gap-6 lg:inset-y-[16svh] lg:h-auto ${pos}`}>
      {products.map((x) => <div key={x.id} className="relative h-full w-36 lg:w-64"><Image src={CUTOUT[x.shape]} alt="" fill sizes="300px" className="object-contain drop-shadow-[0_30px_30px_rgb(40_30_10/.25)]" /></div>)}
    </div>
  );
}

/**
 * One chapter of the ritual: a tall section whose copy sticks to the viewport while the shared
 * 3D stage behind it animates. No scroll-jacking: scrolling stays native (smoothed by Lenis).
 */
export function Chapter({ id, anchor, children, className = "", fallback, fallbackSide, flow }: {
  id: ChapterId; anchor?: string; children: ReactNode; className?: string; fallback?: Product[]; fallbackSide?: "left" | "right" | "center";
  /** Final chapter: content flows normally (no pinned copy) so tall mobile layouts never clip. */
  flow?: boolean;
}) {
  const i = CHAPTER_INDEX[id], c = CHAPTERS[i], failed = useSceneFailed();
  const style: CSSProperties = failed || flow ? { minHeight: "100svh", ...(failed ? { background: flatBackground(i) } : {}) } : { height: `${c.height}svh` };
  return (
    <section id={anchor ?? id} data-scene={id} aria-labelledby={`${id}-title`} className={`relative ${c.tone === "light" ? "tone-light" : ""}`} style={style}>
      <div className={`${failed || flow ? "relative min-h-svh" : "sticky top-0 h-svh overflow-hidden"}`}>
        {failed && fallback && <FallbackPack products={fallback} side={fallbackSide} />}
        <div className={`chapter-copy wrap relative ${flow ? "min-h-svh" : "h-full"} ${className}`}>{children}</div>
      </div>
    </section>
  );
}

/** Small-caps chapter label: "02 · The Label". */
export const Eyebrow = ({ id, children }: { id: ChapterId; children?: ReactNode }) => {
  const c = CHAPTERS[CHAPTER_INDEX[id]];
  return <p className="eyebrow opacity-70" data-split>{children ?? `${c.no} · ${c.name}`}</p>;
};
