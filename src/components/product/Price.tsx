import { money } from "@/lib/products";
import type { Product } from "@/types/product";
export function Price({ product: p, large }: { product: Product; large?: boolean }) {
  if (p.price == null) return <p className="text-sm opacity-75">Price coming soon</p>;
  return (
    <p className={large ? "text-2xl" : "text-base"}><span className="font-bold">{money(p.price, p.currency)}</span>
      {p.originalPrice != null && p.originalPrice > p.price && <> <s className="ml-1 text-[.7em] opacity-70"><span className="sr-only">MRP </span>{money(p.originalPrice, p.currency)}</s></>}</p>
  );
}
