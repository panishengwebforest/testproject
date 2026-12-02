"use client";
import { useSyncExternalStore } from "react";
/** Shared, hydration-safe LocalStorage store. Every component using a store stays in sync, across tabs too. */
export function createStore<T>(key: string, initial: T, sanitize: (v: unknown) => T) {
  let cache = initial, raw: string | null = null, memory: string | null = null;
  const listeners = new Set<() => void>();
  const read = () => { try { return localStorage.getItem(key) ?? memory; } catch { return memory; } };
  const get = (): T => {
    if (typeof window === "undefined") return initial;
    const next = read();
    if (next !== raw) {
      raw = next;
      try { cache = next ? sanitize(JSON.parse(next)) : initial; } catch { cache = initial; }
    }
    return cache;
  };
  const set = (fn: (v: T) => T) => {
    memory = JSON.stringify(fn(get()));
    try { localStorage.setItem(key, memory); } catch { /* private mode: keep in memory */ }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l); window.addEventListener("storage", l);
    return () => { listeners.delete(l); window.removeEventListener("storage", l); };
  };
  const use = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, use };
}
