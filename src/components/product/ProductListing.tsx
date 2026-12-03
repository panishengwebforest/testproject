"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { categories, categoryName, products, search } from "@/lib/products";
import { ProductCard } from "./ProductCard";
import { Button } from "@/components/common/Button";

/** One listing for /shop and every category page. */
export function ProductListing({ fixedCategory, initialQuery = "" }: { fixedCategory?: string; initialQuery?: string }) {
  const [cat, setCat] = useState(fixedCategory ?? "all"), [q, setQ] = useState(initialQuery), [sort, setSort] = useState("featured");
  const inCat = useMemo(() => products.filter((p) => cat === "all" || p.category === cat), [cat]);
  const list = useMemo(() => {
    const r = [...search(q, inCat)];
    if (sort === "az") r.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") r.sort((a, b) => b.name.localeCompare(a.name));
    // Products without a verified price always sort last.
    if (sort === "low" || sort === "high") r.sort((a, b) => a.price == null ? 1 : b.price == null ? -1 : sort === "low" ? a.price - b.price : b.price - a.price);
    return r;
  }, [inCat, q, sort]);
  return (
    <>
      {!fixedCategory && <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {[{ slug: "all", name: "All Products" }, ...categories].map((c) => <button type="button" key={c.slug} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} className={`min-h-11 rounded-full px-5 text-sm font-semibold transition-colors ${cat === c.slug ? "bg-forest text-ivory" : "bg-cream hover:bg-sage/50"}`}>{c.name}</button>)}
      </div>}
      {inCat.length === 0 ? (
        <div className="stage relative overflow-hidden rounded-3xl px-6 py-24 text-center text-charcoal"><div className="specks absolute inset-0 opacity-25" /><div className="relative"><h2 className="display">{categoryName(cat)} <span className="font-light">Coming Soon</span></h2><p className="mx-auto mt-4 mb-8 max-w-md">There are no products here yet. Explore what is available now.</p>{fixedCategory ? <Button href="/shop">View all products</Button> : <Button onClick={() => setCat("all")}>View all products</Button>}</div></div>
      ) : (<>
        <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_15rem]">
          <label className="relative"><span className="sr-only">Search products</span><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60" /><input className="field !pl-11" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products or ingredients" /></label>
          <label><span className="sr-only">Sort products</span><select className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="az">Name: A to Z</option><option value="za">Name: Z to A</option></select></label>
        </div>
        {list.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 3} />)}</div>
          : <div className="rounded-3xl bg-cream p-12 text-center"><p className="mb-5">No products match “{q}”.</p><Button variant="outline" onClick={() => setQ("")}>Clear search</Button></div>}
      </>)}
    </>
  );
}
