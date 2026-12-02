export interface Ingredient { name: string; amount: string | null; family: string; description: string; role: string }
export interface Category { id: string; name: string; slug: string }
export type Marketplace = "amazon" | "flipkart";
export interface Product {
  id: string; name: string; slug: string; category: string; type: string;
  shortDescription: string; description: string;
  price: number | null; originalPrice: number | null; priceNote: string | null; currency: string;
  images: string[]; fallbackImage: string | null;
  model3D: string | null; shape: string; labelTexture: string | null; modelNote: string | null;
  isActive: boolean; netQuantity: string | null; skinType: string | null; shelfLife: string | null; manufacturer: string | null;
  ingredients: Ingredient[]; benefits: { title: string; text: string }[]; freeFrom: string[];
  howToUse: string[]; caution: string | null; faqs: { q: string; a: string }[]; variants: string[];
  marketplaceRating: { marketplace: string; value: number; count: number; asOf: string } | null;
  marketplaces: Record<Marketplace, string>;
}
export interface Brand {
  name: string; tagline: string; description: string; announcement: string;
  contact: Record<"email" | "phone" | "address", string | null>;
  stores: Record<Marketplace, string>; social: Record<string, string | null>;
}
export interface Testimonial { quote: string; name: string; source: string }
