"use client";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
export function Accordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="divide-y divide-forest/15 border-y border-forest/15">
      {items.map((it, i) => (
        <div key={it.q}>
          <h3><button type="button" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left font-semibold">
            {it.q}<Plus size={18} className={`shrink-0 transition-transform ${open === i ? "rotate-45" : ""}`} />
          </button></h3>
          <div id={`${id}-${i}`}><AnimatePresence initial={false}>
            {open === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><p className="max-w-prose pb-5 leading-relaxed opacity-80">{it.a}</p></motion.div>}
          </AnimatePresence></div>
        </div>
      ))}
    </div>
  );
}
