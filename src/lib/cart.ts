import { getById } from "./products";
export interface CartLine { id: string; qty: number }
export const MAX_QTY = 10;
export const clampQty = (n: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(n) || 1));
export const sanitizeCart = (v: unknown): CartLine[] =>
  Array.isArray(v) ? v.filter((l) => l && getById(l.id)).map((l) => ({ id: l.id, qty: clampQty(l.qty) })) : [];
export const addLine = (c: CartLine[], id: string, qty = 1): CartLine[] =>
  c.some((l) => l.id === id) ? c.map((l) => (l.id === id ? { id, qty: clampQty(l.qty + qty) } : l)) : [...c, { id, qty: clampQty(qty) }];
/** Subtotal of priced items only; unpriced items are counted, never shown as zero. */
export const totals = (c: CartLine[]) => c.reduce(
  (t, l) => { const p = getById(l.id); if (p?.price != null) t.subtotal += p.price * l.qty; else t.unpriced++; t.count += l.qty; return t; },
  { subtotal: 0, unpriced: 0, count: 0 });
