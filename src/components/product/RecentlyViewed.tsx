"use client";
import { useRecent } from "@/hooks/useWishlist";
import { getById } from "@/lib/products";
import { ProductCard } from "./ProductCard";
export function RecentlyViewed({ exclude }: { exclude?: string[] }) {
  const list = useRecent().filter((id) => !exclude?.includes(id)).flatMap((id) => getById(id) ?? []);
  return list.length ? <section className="wrap pb-24"><h2 className="mb-8 text-2xl font-bold">Recently viewed</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div></section> : null;
}
