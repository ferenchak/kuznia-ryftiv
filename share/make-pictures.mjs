// Draws the title's picture (tall and wide) and public/og.jpg from the game's own art: the Rift's heart and three of the forty.
// Run by hand after a change: node share/make-pictures.mjs
import sharp from 'sharp';
import { join } from 'node:path';
import { text } from '../share.mjs';
const I = join(import.meta.dirname, '../public/img');
const svg = (w, h, s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`);
/** heroes: [id, centre x, feet y, height, light 0..1], back to front */
async function scene(W, H, heart, heroes, floor) {
  const back = await sharp(join(I, 'v38/story/bottom-0-4k.webp')).resize({ height: heart.h }).toBuffer({ resolveWithObject: true });
  const L = Math.round(heart.x - back.info.width / 2), left = Math.max(0, -L), width = Math.min(W, back.info.width - left);
  const cut = await sharp(back.data).extract({ left, top: 0, width, height: Math.min(H, heart.h) }).toBuffer(), layers = [{ input: cut, left: Math.max(0, L), top: 0 }];
  layers.push({ input: svg(W, H, `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0e15" stop-opacity=".5"/><stop offset=".25" stop-color="#0a0e15" stop-opacity="0"/><stop offset="${floor - 0.3}" stop-color="#0a0e15" stop-opacity=".15"/><stop offset="${Math.min(floor, heart.h / H - 0.01)}" stop-color="#12161d"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#b06bff" stop-opacity=".5"/><stop offset="1" stop-color="#b06bff" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#a)"/><circle cx="${heart.x}" cy="${heart.h * 0.45}" r="${heart.h * 0.4}" fill="url(#g)"/>`), left: 0, top: 0 });
  for (const [id, x, feet, h, light] of heroes) {
    const f = await sharp(join(I, `v47/h/${id}.webp`)).resize({ height: h }).modulate({ brightness: light }).png().toBuffer({ resolveWithObject: true }), w = f.info.width;
    const x0 = Math.round(x - w / 2), y0 = feet - h, cl = Math.max(0, -x0), cw = Math.min(w - cl, W - Math.max(0, x0)), ch = Math.min(h, H - y0);
    layers.push({ input: await sharp(f.data).extract({ left: cl, top: 0, width: cw, height: ch }).png().toBuffer(), left: Math.max(0, x0), top: y0 });
  }
  // the ground swallows their legs, so the words below stand on a quiet dark
  layers.push({ input: svg(W, H, `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="${floor - 0.22}" stop-color="#12161d" stop-opacity="0"/><stop offset="${floor}" stop-color="#12161d"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#b)"/>`), left: 0, top: 0 });
  return sharp({ create: { width: W, height: H, channels: 3, background: '#12161d' } }).composite(layers).png().toBuffer();
}
const tall = await scene(1242, 1900, { x: 621, h: 1500 }, [['vira', 285, 1690, 1010, 0.82], ['alder', 1010, 1700, 1190, 0.85], ['bor', 620, 1800, 1110, 1]], 0.97);
await sharp(tall).webp({ quality: 82 }).toFile(join(I, 'v53/title-tall.webp'));
const wide = await scene(2400, 1350, { x: 1590, h: 1350 }, [['vira', 1180, 1330, 1010, 0.82], ['alder', 2060, 1340, 1200, 0.85], ['bor', 1590, 1440, 1130, 1]], 1.02);
await sharp(wide).webp({ quality: 82 }).toFile(join(I, 'v53/title-wide.webp'));
const og = await scene(1200, 630, { x: 850, h: 720 }, [['vira', 660, 640, 500, 0.82], ['alder', 1090, 645, 580, 0.85], ['bor', 860, 690, 560, 1]], 1.1);
const T = [[await text('Riftforge', 'almendra-700', 74, '#ffc247'), 64, 96], [await text('10,000 heroes.', 'exo2-700', 74, '#f3ead8'), 64, 236], [await text('Not one more, ever.', 'exo2-600', 50, '#f3ead8'), 64, 330], [await text('Each has a number. A free browser game.', 'exo2-500', 26, '#cfd5e6'), 64, 470]];
await sharp(og).composite([{ input: svg(1200, 630, '<defs><linearGradient id="l"><stop offset="0" stop-color="#0d1118" stop-opacity=".95"/><stop offset=".4" stop-color="#0d1118" stop-opacity=".78"/><stop offset=".62" stop-color="#0d1118" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#l)"/>'), left: 0, top: 0 }, ...T.map(([t, left, top]) => ({ input: t.data, left, top }))]).jpeg({ quality: 86, mozjpeg: true }).toFile(join(I, '../og.jpg'));
