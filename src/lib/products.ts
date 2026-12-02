import data from "@/data/products.json";
import type { Brand, Category, Product, Testimonial } from "@/types/product";
export const brand: Brand = data.brand;
export const categories: Category[] = data.categories;
export const testimonials = data.testimonials as Testimonial[];
export const products: Product[] = (data.products as Product[]).filter((p) => p.isActive);
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const getById = (id: string) => products.find((p) => p.id === id);
export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const byCategory = (slug: string) => products.filter((p) => p.category === slug);
export const categoryName = (slug: string) => getCategory(slug)?.name ?? slug;
export const related = (p: Product) =>
  products.filter((x) => x.id !== p.id).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 3);
export const search = (q: string, list = products) => {
  const s = q.trim().toLowerCase();
  if (!s) return list;
  return list.filter((p) => [p.name, p.type, p.shortDescription, categoryName(p.category), ...p.ingredients.map((i) => i.name)].join(" ").toLowerCase().includes(s));
};
export const money = (n: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
