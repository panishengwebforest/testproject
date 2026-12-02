/**
 * Per-product 3D configuration, keyed by `shape` in products.json.
 * Model file and label texture paths live in products.json (`model3D`, `labelTexture`).
 */
export interface Product3DConfig { accent: string; glow: string; edge: string; light: string; cameraZ: number }
export const PRODUCT_3D: Record<string, Product3DConfig> = {
  "face-wash": { accent: "#14582e", glow: "#3f7a58", edge: "#0d2419", light: "#d9f2df", cameraZ: 7.9 },
  "body-wash": { accent: "#7653A5", glow: "#9a7cc9", edge: "#2a1a46", light: "#e6d9ff", cameraZ: 7.9 },
};
export const product3D = (shape: string) => PRODUCT_3D[shape] ?? PRODUCT_3D["face-wash"];
