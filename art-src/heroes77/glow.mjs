// The rune light of a texture as an emissive map: the bright, saturated cyan-to-violet pixels, the rest black.
import sharp from 'sharp';
export async function glow(doc, size, gain = 1) {
  const m = doc.getRoot().listMaterials()[0], t = m.getBaseColorTexture(); if (!t) return;
  const { data, info } = await sharp(t.getImage()).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, sat = mx ? d / mx : 0;
    let h = !d ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    const s = (x, a, c) => { x = Math.max(0, Math.min(1, (x - a) / (c - a))); return x * x * (3 - 2 * x); };
    const k = ((h > 160 && h < 318) || (h > 130 && sat > 0.75)) ? s(sat, 0.34, 0.6) * s(mx, 0.42, 0.72) : 0; if (k > 0.5) n++;
    data[i] *= k; data[i + 1] *= k; data[i + 2] *= k;
  }
  const img = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: 78 }).toBuffer();
  m.setEmissiveTexture(doc.createTexture('glow').setImage(new Uint8Array(img)).setMimeType('image/webp')).setEmissiveFactor([gain, gain, gain]);
  return (n / data.length * 300).toFixed(1) + '% glows';
}
// Flat lime glass (Ilunae's vials came out as one neon green): emerald liquid with lighter bubbles and a darker rim.
export async function emerald(doc) {
  const t = doc.getRoot().listMaterials()[0].getBaseColorTexture(), W = 1024;
  const { data, info } = await sharp(t.getImage()).resize(W, W).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bub = Array.from({ length: 1500 }, (_, i) => { const q = k => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return [q(1) * W, q(2) * W, 2 + q(3) * q(3) * 11]; }), lit = new Float32Array(W * W);
  for (const [x, y, r] of bub) for (let v = Math.max(0, y - r | 0); v < Math.min(W, y + r); v++) for (let u = Math.max(0, x - r | 0); u < Math.min(W, x + r); u++) { const d = Math.hypot(u - x, v - y) / r; if (d < 1) lit[v * W + u] = Math.max(lit[v * W + u], d > 0.7 ? 1 - Math.abs(d - 0.84) / 0.16 : 0.25); }
  let n = 0;
  for (let p = 0, i = 0; p < W * W; p++, i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2]; if (g < 110 || r > g * 0.6 || b > g * 0.6) continue; n++;
    const u = p % W, v = p / W | 0, s = 0.5 + 0.25 * Math.sin(u * 0.021 + 2 * Math.sin(v * 0.017)) + 0.25 * Math.sin(v * 0.029 + 2 * Math.sin(u * 0.013)), k = Math.min(1, s * 0.55 + lit[p] * 0.6);
    data[i] = 14 + 150 * k * k; data[i + 1] = 120 + 135 * k; data[i + 2] = 70 + 120 * k;
  }
  t.setImage(new Uint8Array(await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer())).setMimeType('image/png'); console.log('emerald', (n / W / W * 100).toFixed(1) + '%');
}
