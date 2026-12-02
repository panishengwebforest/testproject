// Cuts the carton + bottle out of the white-background pack photo (fw-1.jpg).
import sharp from "sharp";
const dir = "public/images/products/face-wash/";
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1495" height="1500"><g fill="#fff">
<path d="M253 52 L273 1 L964 14 L967 1469 L274 1486 L254 1456 Z"/>
<rect x="997" y="366" width="390" height="1124" rx="46"/><rect x="1078" y="340" width="228" height="40"/>
<rect x="1060" y="162" width="266" height="189" rx="9"/><rect x="1099" y="108" width="186" height="62"/><rect x="1070" y="89" width="244" height="28" rx="12"/></g></svg>`);
const { data, info } = await sharp(dir + "fw-1.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const alpha = await sharp(mask).resize(info.width, info.height).blur(0.8).extractChannel("alpha").raw().toBuffer();
const rgba = Buffer.alloc(info.width * info.height * 4);
for (let i = 0; i < alpha.length; i++) { rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = alpha[i]; }
await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: 245, top: 0, width: 1150, height: 1495 }).webp({ quality: 92 }).toFile(dir + "pack-cutout.webp");
