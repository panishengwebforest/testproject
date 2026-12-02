"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
type V = "solid" | "outline" | "light" | "ghost";
const styles: Record<V, string> = {
  solid: "bg-forest text-ivory hover:bg-charcoal", outline: "border border-forest/40 text-forest hover:border-forest hover:bg-forest/5",
  light: "bg-ivory text-forest hover:bg-white", ghost: "border border-ivory/40 text-ivory hover:bg-ivory/10",
};
interface P { children: ReactNode; variant?: V; href?: string; onClick?: () => void; disabled?: boolean; type?: "button" | "submit"; className?: string }
export function Button({ children, variant = "solid", href, onClick, disabled, type = "button", className = "" }: P) {
  const cls = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`;
  if (!href) return <motion.button whileTap={{ scale: 0.97 }} type={type} onClick={onClick} disabled={disabled} className={cls}>{children}</motion.button>;
  return href.startsWith("http")
    ? <motion.a whileTap={{ scale: 0.97 }} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</motion.a>
    : <motion.span whileTap={{ scale: 0.97 }} className="inline-flex"><Link href={href} className={`w-full ${cls}`}>{children}</Link></motion.span>;
}
