"use client";
import { useEffect } from "react";
import { motion } from "framer-motion";
let first = true;
export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => { first = false; }, []);
  return <motion.div initial={first ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>{children}</motion.div>;
}
