"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!; d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; d.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }} className={`modal ${wide ? "max-w-3xl" : "max-w-xl"}`}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 sm:p-8">
        <div className="mb-5 flex items-start justify-between gap-4"><h2 className="text-xl font-bold">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="icon-btn -mr-2 -mt-2"><X size={20} /></button></div>
        {children}
      </motion.div>
    </dialog>
  );
}
