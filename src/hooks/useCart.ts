"use client";
import { createStore } from "./useLocalStorage";
import { addLine, clampQty, sanitizeCart, totals, type CartLine } from "@/lib/cart";
const store = createStore<CartLine[]>("hh-cart", [], sanitizeCart);
const add = (id: string, qty = 1) => store.set((c) => addLine(c, id, qty));
const remove = (id: string) => store.set((c) => c.filter((l) => l.id !== id));
const setQty = (id: string, qty: number) => store.set((c) => c.map((l) => (l.id === id ? { id, qty: clampQty(qty) } : l)));
export function useCart() { const lines = store.use(); return { lines, ...totals(lines), add, remove, setQty }; }
