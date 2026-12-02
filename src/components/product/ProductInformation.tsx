"use client";
import { useEffect, useState } from "react";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/types/product";
import { categoryName } from "@/lib/products";
import { MAX_QTY } from "@/lib/cart";
import { useCart } from "@/hooks/useCart";
import { addRecent, useWishlist } from "@/hooks/useWishlist";
import { Button } from "@/components/common/Button";
import { MarketplaceButtons } from "./MarketplaceButtons";
import { MarketplaceModal } from "./MarketplaceModal";
import { Price } from "./Price";
export function Quantity({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <div className="inline-flex items-center rounded-full border border-forest/30"><button type="button" className="icon-btn" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></button><span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{value}</span><button type="button" className="icon-btn" aria-label="Increase quantity" disabled={value >= MAX_QTY} onClick={() => onChange(value + 1)}><Plus size={16} /></button></div>;
}
export function ProductInformation({ product: p }: { product: Product }) {
  const { add } = useCart(), { has, toggle } = useWishlist();
  const [qty, setQty] = useState(1), [buy, setBuy] = useState(false), [added, setAdded] = useState(false);
  useEffect(() => { addRecent(p.id); }, [p.id]);
  return (
    <div>
      <p className="text-sm opacity-75">{categoryName(p.category)}</p>
      <h1 className="display mt-2">{p.name}</h1>
      <p className="mt-5 max-w-prose leading-relaxed">{p.description}</p>
      <div className="my-6"><Price product={p} large />{p.priceNote && <p className="mt-1 text-xs opacity-75">{p.priceNote}</p>}</div>
      {p.variants.length > 0 && <p className="mb-6 text-sm">Size: {p.variants.map((v) => <span key={v} className="ml-2 rounded-full border border-forest px-4 py-2 font-semibold">{v}</span>)}</p>}
      <div className="flex flex-wrap gap-3"><Quantity value={qty} onChange={setQty} /><Button variant="outline" onClick={() => { add(p.id, qty); setAdded(true); }}><ShoppingBag size={17} />Add to Cart</Button><Button variant="outline" onClick={() => toggle(p.id)}><Heart size={17} fill={has(p.id) ? "currentColor" : "none"} />{has(p.id) ? "In Wishlist" : "Add to Wishlist"}</Button></div>
      <p role="status" className="mt-2 min-h-5 text-sm">{added && "Added to your cart."}</p>
      <Button onClick={() => setBuy(true)} className="mt-2 w-full">Buy Now</Button>
      <div className="mt-8 rounded-3xl bg-cream p-6"><h2 className="mb-4 font-bold">Buy from a marketplace</h2><MarketplaceButtons product={p} /></div>
      {buy && <MarketplaceModal products={[p]} onClose={() => setBuy(false)} />}
    </div>
  );
}
