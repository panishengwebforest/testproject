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

const NAV = [["Home", "/"], ["Shop", "/shop"], ["Face Care", "/category/face-care"], ["Body Care", "/category/body-care"], ["About", "/about"], ["Contact", "/contact"]];
const Badge = ({ n }: { n: number }) => n > 0 ? <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">{n}</span> : null;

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

/**
 * Minimal sticky nav. Hides while scrolling down, returns on scroll up. On the homepage it stays
 * transparent and switches ink/ivory with the chapter tone (html[data-tone]) so it is legible on
 * every chapter colour; elsewhere it gains a soft ivory veil once the page scrolls.
 */
export function Header() {
  const path = usePathname(), home = path === "/";
  const [hidden, setHidden] = useState(false), [scrolled, setScrolled] = useState(false), [overFooter, setOverFooter] = useState(false);
  const [menu, setMenu] = useState(false), [find, setFind] = useState(false);
  const { count } = useCart(), { ids } = useWishlist();
  useEffect(() => {
    let last = scrollY;
    const f = () => {
      const y = scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > 140); last = y; }
      const foot = document.querySelector("footer");
      setOverFooter(!!foot && foot.getBoundingClientRect().top < 64);
    };
    f();
    addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => { setMenu(false); setFind(false); setHidden(false); }, [path]);
  const veil = !home && scrolled && !menu;
  return (
    <header data-over-footer={overFooter || undefined} data-home={home || undefined}
      className={`site-header sticky top-0 z-50 transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${hidden && !menu ? "-translate-y-full" : ""} ${veil ? "bg-ivory/80 backdrop-blur-md" : ""} ${menu ? "bg-ivory text-ink" : ""}`}>
      <div className="wrap flex h-18 items-center justify-between gap-4">
        <Link href="/" aria-label="HARMELY HARVEST home" className="text-[0.95rem] sm:text-base"><Wordmark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {NAV.map(([l, h]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className={`link-u text-[0.72rem] font-semibold uppercase tracking-[0.18em] ${path === h ? "is-current" : ""}`}>{l}</Link>)}
        </nav>
        <div className="-mr-2 flex items-center">
          <button type="button" className="icon-btn" aria-label="Search" onClick={() => setFind(true)}><Search size={17} strokeWidth={1.5} /></button>
          <Link href="/wishlist" className="icon-btn relative" aria-label={`Wishlist, ${ids.length} items`}><Heart size={17} strokeWidth={1.5} /><Badge n={ids.length} /></Link>
          <Link href="/cart" className="icon-btn relative" aria-label={`Cart, ${count} items`}><ShoppingBag size={17} strokeWidth={1.5} /><Badge n={count} /></Link>
          <button type="button" className="icon-btn lg:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}</button>
        </div>
      </div>
      <AnimatePresence>{menu && (
        <motion.nav aria-label="Mobile" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden bg-ivory lg:hidden">
          <ul className="wrap pb-8 pt-2">{NAV.map(([l, h]) => <li key={h}><Link href={h} onClick={() => setMenu(false)} className="block border-b border-ink/10 py-4 font-display text-3xl">{l}</Link></li>)}</ul>
        </motion.nav>)}</AnimatePresence>
      {find && <SearchDialog onClose={() => setFind(false)} />}
    </header>
  );
}
