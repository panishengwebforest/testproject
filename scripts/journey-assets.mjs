// Carton front panel (rectified from fw-1.jpg) and Body Wash cutout (from bw-1.jpg).
import sharp from "sharp";
const fw = "public/images/products/face-wash/", bw = "public/images/products/body-wash/";
{
  const { data, info } = await sharp(fw + "fw-1.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = 1024, H = 2168, out = Buffer.alloc(W * H * 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / (W - 1), v = j / (H - 1);
    const x = Math.min(info.width - 1, Math.round(275 + u * 688)), top = 5 + u * 12, bot = 1481 - u * 14;
    const y = Math.round(top + v * (bot - top)), s = (y * info.width + x) * 3, o = (j * W + i) * 3;
    for (let k = 0; k < 3; k++) out[o + k] = data[s + k];
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 92 }).toFile(fw + "carton-front.webp");
}
{
  const { data, info } = await sharp(bw + "bw-1.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}"><g fill="#fff"><rect x="88" y="308" width="478" height="1186" rx="44"/><rect x="226" y="275" width="196" height="40"/><path d="M202 280 L203 24 Q203 18 210 16 Q328 -6 444 16 Q450 18 450 24 L454 280 Z"/></g></svg>`);
  const a = await sharp(mask).blur(0.8).extractChannel("alpha").raw().toBuffer();
  const rgba = Buffer.alloc(a.length * 4);
  for (let i = 0; i < a.length; i++) { for (let k = 0; k < 3; k++) rgba[i * 4 + k] = data[i * 3 + k]; rgba[i * 4 + 3] = a[i]; }
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 92 }).toFile(bw + "bottle-cutout.webp");
}
