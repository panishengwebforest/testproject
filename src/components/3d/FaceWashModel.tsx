"use client";
import type { Product } from "@/types/product";
import type { BottleFx } from "./bottleKit";
import { FaceWash3D } from "./FaceWash3D";
import { ProductModel } from "./ProductModel";

/** 3% AHA-BHA Face Wash: clear bottle, white pump, green-and-white label (`model3D` GLB when supplied). */
export function FaceWashModel({ product, low, fx }: { product: Product; low: boolean; fx?: BottleFx }) {
  return <ProductModel product={product} procedural={product.labelTexture ? <FaceWash3D labelTexture={product.labelTexture} low={low} fx={fx} /> : null} />;
}
