"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { search } from "@/lib/products";
import { Modal } from "@/components/common/Modal";
import { Wordmark } from "@/components/common/Wordmark";

const NAV = [["Home", "/"], ["Shop", "/shop"], ["Face Care", "/category/face-care"], ["Body Care", "/category/body-care"], ["About Us", "/about"], ["Contact", "/contact"]];
const Badge = ({ n }: { n: number }) => n > 0 ? <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-charcoal">{n}</span> : null;

function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const res = search(q);
  return (
    <Modal title="Search products" onClose={onClose}>
      <form action="/shop" onSubmit={onClose}>
        <input autoFocus name="q" value={q} onChange={(e) => setQ(e.target.value)} className="field" placeholder="Product or ingredient" aria-label="Search products" />
      </form>
      <ul className="mt-4" aria-live="polite">
        {res.map((p) => <li key={p.id}><Link href={`/product/${p.slug}`} onClick={onClose} className="block rounded-xl px-3 py-3 hover:bg-cream"><span className="font-semibold">{p.name}</span><span className="block text-sm opacity-75">{p.shortDescription}</span></Link></li>)}
        {!res.length && <li className="p-3 text-sm">No products match “{q}”.</li>}
      </ul>
    </Modal>
  );
}

export function Header() {
  const path = usePathname();
  const [solid, setSolid] = useState(false), [menu, setMenu] = useState(false), [find, setFind] = useState(false);
  const { count } = useCart(), { ids } = useWishlist();
  useEffect(() => {
    const f = () => setSolid(scrollY > 30); f();
    addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => { setMenu(false); setFind(false); }, [path]);
  return (
    <header className={`sticky top-0 z-50 transition-colors duration-300 ${solid || menu ? "bg-ivory/95 text-forest shadow-[0_1px_0_rgb(38_60_50/.12)] backdrop-blur" : path === "/" ? "bg-transparent text-ivory" : "bg-transparent"}`}>
      <div className="wrap flex h-18 items-center justify-between gap-4">
        <Link href="/" aria-label="HARMELY HARVEST home"><Wordmark className="text-base sm:text-lg" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium lg:flex">
          {NAV.map(([l, h]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="relative py-2 hover:opacity-70">{l}{path === h && <motion.span layoutId="nav" className="absolute inset-x-0 bottom-0 h-0.5 bg-gold" />}</Link>)}
        </nav>
        <div className="flex items-center">
          <button type="button" className="icon-btn" aria-label="Search" onClick={() => setFind(true)}><Search size={19} /></button>
          <Link href="/wishlist" className="icon-btn relative" aria-label={`Wishlist, ${ids.length} items`}><Heart size={19} /><Badge n={ids.length} /></Link>
          <Link href="/cart" className="icon-btn relative" aria-label={`Cart, ${count} items`}><ShoppingBag size={19} /><Badge n={count} /></Link>
          <button type="button" className="icon-btn lg:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </div>
      <AnimatePresence>{menu && (
        <motion.nav aria-label="Mobile" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden bg-ivory lg:hidden">
          <ul className="wrap pb-6">{NAV.map(([l, h]) => <li key={h}><Link href={h} onClick={() => setMenu(false)} className="block border-b border-forest/10 py-3.5 text-lg font-semibold">{l}</Link></li>)}</ul>
        </motion.nav>)}</AnimatePresence>
      {find && <SearchDialog onClose={() => setFind(false)} />}
    </header>
  );
}
