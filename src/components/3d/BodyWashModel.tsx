"use client";
import type { Product } from "@/types/product";
import type { BottleFx } from "./bottleKit";
import { BodyWash3D } from "./BodyWash3D";
import { ProductModel } from "./ProductModel";

/** 8% AHA-BHA-PHA Body Wash: lavender gel, white flip-top, purple-and-white label (`model3D` GLB when supplied). */
export function BodyWashModel({ product, low, fx }: { product: Product; low: boolean; fx?: BottleFx }) {
  return <ProductModel product={product} procedural={<BodyWash3D labelTexture={product.labelTexture} low={low} fx={fx} />} />;
}
