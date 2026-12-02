"use client";
import { createStore } from "./useLocalStorage";
import { sanitizeIds, toggleId } from "@/lib/wishlist";
const store = createStore<string[]>("hh-wishlist", [], sanitizeIds);
const recent = createStore<string[]>("hh-recent", [], sanitizeIds);
const toggle = (id: string) => store.set((l) => toggleId(l, id));
export function useWishlist() { const ids = store.use(); return { ids, has: (id: string) => ids.includes(id), toggle }; }
export const addRecent = (id: string) => recent.set((l) => [id, ...l.filter((x) => x !== id)].slice(0, 6));
export const useRecent = () => recent.use();
