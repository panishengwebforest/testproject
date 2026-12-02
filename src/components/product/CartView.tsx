"use client";
import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { getById, money } from "@/lib/products";
import { Button } from "@/components/common/Button";
import { MarketplaceModal } from "./MarketplaceModal";
import { Price } from "./Price";
import { ProductCard, ProductThumb } from "./ProductCard";
import { Quantity } from "./ProductInformation";
const Empty = ({ what }: { what: string }) => <div className="rounded-3xl bg-cream px-6 py-20 text-center"><p className="mb-6 text-lg">Your {what} is empty.</p><Button href="/shop">Continue Shopping</Button></div>;
export function CartView() {
  const { lines, subtotal, unpriced, remove, setQty } = useCart();
  const [open, setOpen] = useState(false);
  if (!lines.length) return <Empty what="cart" />;
  const items = lines.flatMap((l) => { const p = getById(l.id); return p ? [{ p, qty: l.qty }] : []; });
  return <div className="grid items-start gap-10 lg:grid-cols-[1.7fr_1fr]">
    <ul className="divide-y divide-forest/15 border-y border-forest/15">{items.map(({ p, qty }) => <li key={p.id} className="flex gap-5 py-6"><div className="relative size-24 shrink-0 overflow-hidden rounded-2xl sm:size-32"><ProductThumb product={p} sizes="128px" /></div><div className="min-w-0 flex-1"><Link href={`/product/${p.slug}`} className="font-bold hover:underline">{p.name}</Link><div className="my-2"><Price product={p} /></div><div className="flex items-center gap-2"><Quantity value={qty} onChange={(n) => setQty(p.id, n)} /><button type="button" className="icon-btn" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}><Trash2 size={18} /></button></div></div></li>)}</ul>
    <aside className="rounded-3xl bg-cream p-7"><div className="flex justify-between text-lg font-bold"><span>Subtotal</span><span>{subtotal > 0 ? money(subtotal) : "Not available"}</span></div><p className="mt-3 text-sm opacity-80">{unpriced > 0 && `${unpriced} product${unpriced > 1 ? "s" : ""} without a price ${unpriced > 1 ? "are" : "is"} not included. `}You pay on the marketplace, where the final price is shown.</p><Button className="mt-6 w-full" onClick={() => setOpen(true)}>Checkout</Button><Button href="/shop" variant="outline" className="mt-3 w-full">Continue Shopping</Button></aside>
    {open && <MarketplaceModal products={items.map((i) => i.p)} onClose={() => setOpen(false)} />}
  </div>;
}
export function WishlistView() {
  const { ids } = useWishlist();
  if (!ids.length) return <Empty what="wishlist" />;
  return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{ids.flatMap((id) => getById(id) ?? []).map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
