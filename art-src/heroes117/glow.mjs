// The rune light of a texture as an emissive map: the bright, saturated cyan-to-violet pixels, the rest black.
import sharp from 'sharp';
// `warm` adds embers: the hot orange of a furnace, never brass, leather or skin; 'green' adds bright potions instead, never moss or cloth.
export async function glow(doc, size, gain = 1, warm = false) {
  const m = doc.getRoot().listMaterials()[0], t = m.getBaseColorTexture(); if (!t) return;
  const { data, info } = await sharp(t.getImage()).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, sat = mx ? d / mx : 0;
    let h = !d ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    const s = (x, a, c) => { x = Math.max(0, Math.min(1, (x - a) / (c - a))); return x * x * (3 - 2 * x); };
    const k = ((h > 160 && h < 318) || (h > 130 && sat > 0.75)) ? s(sat, 0.34, 0.6) * s(mx, 0.42, 0.72) : warm === 'green' ? (h > 75 && h <= 130 ? s(sat, 0.55, 0.75) * s(mx, 0.5, 0.75) : 0) : warm && (h < 48 || h > 352) ? s(sat, 0.74, 0.9) * s(mx, 0.72, 0.92) : 0; if (k > 0.5) n++;
    data[i] *= k; data[i + 1] *= k; data[i + 2] *= k;
  }
  const img = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: 78 }).toBuffer();
  m.setEmissiveTexture(doc.createTexture('glow').setImage(new Uint8Array(img)).setMimeType('image/webp')).setEmissiveFactor([gain, gain, gain]);
  return (n / data.length * 300).toFixed(1) + '% glows';
}
