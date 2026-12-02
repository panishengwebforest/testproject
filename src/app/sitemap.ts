import type { MetadataRoute } from "next";
import { categories, products, siteUrl } from "@/lib/products";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/shop", "/about", "/contact", ...categories.map((c) => `/category/${c.slug}`), ...products.map((p) => `/product/${p.slug}`)].map((u) => ({ url: siteUrl + u }));
}
