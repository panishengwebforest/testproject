"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Ingredient } from "@/types/product";
import { reducedMotion } from "@/lib/animations";
const MoleculeScene = dynamic(() => import("@/components/3d/MoleculeScene"), { ssr: false });
export function IngredientDetails({ ingredients }: { ingredients: Ingredient[] }) {
  const [i, setI] = useState(0), [seen, setSeen] = useState(false), [visible, setVisible] = useState(false), [still, setStill] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setStill(reducedMotion());
    const io = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); if (e.isIntersecting) setSeen(true); }); io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const item = ingredients[Math.min(i, ingredients.length - 1)];
  return (
    <div ref={ref} className="grid items-stretch gap-6 lg:grid-cols-2">
      <div className="relative min-h-80 overflow-hidden rounded-3xl bg-cream sm:min-h-105" aria-hidden>{seen && <div className="absolute inset-0"><MoleculeScene name={item.name} visible={visible} still={still} /></div>}</div>
      <div>
        <ul className="grid gap-2">{ingredients.map((x, n) => <li key={x.name}><button type="button" aria-pressed={x === item} onClick={() => setI(n)} className={`flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl px-5 text-left transition-colors ${x === item ? "bg-forest text-ivory" : "bg-cream hover:bg-sage/40"}`}><span className="font-semibold">{x.name}</span><span className="text-sm">{x.amount ? `${x.amount} ${x.family}` : x.family}</span></button></li>)}</ul>
        <AnimatePresence mode="wait"><motion.div key={item.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-6 leading-relaxed" aria-live="polite"><p className="text-lg font-semibold">{item.description}</p><p className="mt-2 opacity-80">{item.role}</p></motion.div></AnimatePresence>
      </div>
    </div>
  );
}
