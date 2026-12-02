import { getById } from "./products";
export const sanitizeIds = (v: unknown): string[] => Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === "string" && getById(id)))] : [];
export const toggleId = (l: string[], id: string) => l.includes(id) ? l.filter((x) => x !== id) : [...l, id];
