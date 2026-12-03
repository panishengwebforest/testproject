"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, Heart } from "lucide-react";
import type { Product } from "@/types/product";
import { categoryName } from "@/lib/products";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { MarketplaceModal } from "./MarketplaceModal";
import { MarketplaceButtons } from "./MarketplaceButtons";
import { Price } from "./Price";

export function ProductThumb({ product: p, sizes, eager }: { product: Product; sizes: string; eager?: boolean }) {
  return p.images[0]
    ? <Image src={p.images[0]} alt={p.name} fill sizes={sizes} loading={eager ? "eager" : undefined} className="bg-white object-contain" />
    : <div className="stage absolute inset-0 grid place-items-center p-3 text-center text-xs font-semibold text-charcoal">Packaging image coming soon</div>;
}
/** `eager`: first row of a listing, so the above-the-fold image is not lazy-loaded (LCP). */
export function ProductCard({ product: p, eager }: { product: Product; eager?: boolean }) {
  const { has, toggle } = useWishlist(), { add } = useCart();
  const [open, setOpen] = useState<"buy" | "quick" | null>(null);
  const loved = has(p.id);
  return (
    <motion.article whileHover={{ y: -6 }} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white">
      <div className="relative aspect-square overflow-hidden">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <ProductThumb product={p} sizes="(max-width: 640px) 100vw, 40vw" eager={eager} />
          {p.images[1] && <Image src={p.images[1]} alt="" fill sizes="(max-width: 640px) 100vw, 40vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        </Link>
        <div className="absolute left-3 top-3 flex flex-col gap-2">
          <button type="button" className="icon-btn bg-white/90 shadow-sm" aria-pressed={loved} aria-label={loved ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`} onClick={() => toggle(p.id)}><Heart size={18} fill={loved ? "currentColor" : "none"} /></button>
          <button type="button" className="icon-btn bg-white/90 shadow-sm" aria-label={`Quick preview of ${p.name}`} onClick={() => setOpen("quick")}><Eye size={18} /></button>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm opacity-75">{categoryName(p.category)}</p>
        <h3 className="mt-1 text-xl font-bold leading-snug"><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>
        <p className="mt-2 mb-4 text-sm leading-relaxed opacity-80">{p.shortDescription}</p>
        <div className="mt-auto"><Price product={p} /><div className="mt-4 grid grid-cols-2 gap-3"><Button href={`/product/${p.slug}`} variant="outline" className="!px-3">View Details</Button><Button onClick={() => setOpen("buy")} className="!px-3">Buy Now</Button></div></div>
      </div>
      {open === "buy" && <MarketplaceModal products={[p]} onClose={() => setOpen(null)} />}
      {open === "quick" && <Modal title={p.name} onClose={() => setOpen(null)} wide>
        <div className="grid gap-6 sm:grid-cols-2"><div className="relative aspect-square overflow-hidden rounded-2xl"><ProductThumb product={p} sizes="400px" /></div>
          <div className="space-y-4"><p className="leading-relaxed">{p.description}</p><p className="text-sm">{p.ingredients.map((i) => i.name).join(", ")}</p><Price product={p} /><Button className="w-full" onClick={() => { add(p.id); setOpen(null); }}>Add to Cart</Button><MarketplaceButtons product={p} compact /></div></div>
      </Modal>}
    </motion.article>
  );
}
