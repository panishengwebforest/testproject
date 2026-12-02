// Unrolls the Body Wash label from the real pack photo (bw-1.jpg) using the bottle's cylinder geometry.
import sharp from "sharp";
const dir = "public/images/products/body-wash/", CX = 327, R = 240, Y0 = 368, H0 = 1052, S = 2;
const { data, info } = await sharp(dir + "bw-1.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const px = (a, b) => { const i = (b * info.width + a) * 3; return (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255; };
const lum = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (px(a, b) * (1 - u) + px(a + 1, b) * u) * (1 - v) + (px(a, b + 1) * (1 - u) + px(a + 1, b + 1) * u) * v; };
const step = (l) => { const t = Math.max(0, Math.min(1, (0.84 - l) / 0.24)); return t * t * (3 - 2 * t); };
const W = Math.round(2 * Math.PI * R * S), H = H0 * S, out = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const th = (i / S - W / S / 2) / R, y = Y0 + j / S, x = CX + Math.sin(th) * R;
  const a = Math.abs(th) < 1.04 && y > 400 && y < 1395 ? step(lum(x, y)) : 0;
  const c = (y > 1250 && y < 1300 && x < 312) || y > 1335 ? [32, 30, 36] : [88, 54, 138], o = (j * W + i) * 3;
  for (let k = 0; k < 3; k++) out[o + k] = Math.round(250 * (1 - a) + c[k] * a);
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(2048).webp({ quality: 92 }).toFile(dir + "label.webp");
