"use client";
import type { Product } from "@/types/product";
import { Modal } from "@/components/common/Modal";
import { MarketplaceButtons } from "./MarketplaceButtons";
export function MarketplaceModal({ products, onClose }: { products: Product[]; onClose: () => void }) {
  return (
    <Modal title="Choose Where You Would Like to Shop" onClose={onClose}>
      {products.length > 1 && <p className="mb-5 text-sm opacity-80">Each product is bought separately from its own marketplace listing.</p>}
      <ul className="space-y-6">{products.map((p) => <li key={p.id}><p className="mb-3 font-semibold">{p.name}</p><MarketplaceButtons product={p} verb="Continue with" /></li>)}</ul>
    </Modal>
  );
}
