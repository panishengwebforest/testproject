// Rebuilds the unrolled bottle label + farmer mark from the real pack photo (fw-1.jpg).
import sharp from "sharp";
const dir = "public/images/products/face-wash/";
const { data, info } = await sharp(dir + "fw-1.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const lum = (x, y) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const p = (a, b) => { const i = (Math.min(b, info.height - 1) * info.width + Math.min(a, info.width - 1)) * 3; return (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255; };
  return (p(x0, y0) * (1 - fx) + p(x0 + 1, y0) * fx) * (1 - fy) + (p(x0, y0 + 1) * (1 - fx) + p(x0 + 1, y0 + 1) * fx) * fy;
};
const step = (l) => { const t = Math.max(0, Math.min(1, (0.74 - l) / 0.34)); return t * t * (3 - 2 * t); };
const S = 2, W = Math.round(Math.PI * 393 * S), H = 990 * S;
const out = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const bx = 622 + (i / S - W / S / 2) / 0.686, by0 = 148 + (j / S + 423 - 495) / 0.716;
  const by = by0 + (bx - 622) * 0.0000185 * (750 - by0);
  let a = 0;
  if (bx > 300 && bx < 930 && by > 60 && by < 1420) a = step(lum(bx, by));
  const black = (by > 1165 && bx < 605) || by > 1300;
  const c = black ? [26, 28, 27] : [20, 88, 46], o = (j * W + i) * 3;
  for (let k = 0; k < 3; k++) out[o + k] = Math.round(250 * (1 - a) + c[k] * a);
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(2048).webp({ quality: 92 }).toFile(dir + "label.webp");
const mw = 260, mh = 460, m = Buffer.alloc(mw * mh * 4);
for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
  const o = (j * mw + i) * 4; m[o] = 20; m[o + 1] = 88; m[o + 2] = 46;
  m[o + 3] = Math.round(255 * (i < 6 && j < 330 ? 0 : step(lum(645 + i, 755 + j))));
}
await sharp(m, { raw: { width: mw, height: mh, channels: 4 } }).png().toFile("public/images/farmer-mark.png");
await sharp(dir + "fw-1.jpg").extract({ left: 975, top: 60, width: 440, height: 1437 }).webp({ quality: 92 }).toFile(dir + "bottle.webp");
