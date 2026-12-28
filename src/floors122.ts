// The floors of a battle hall (v122). Each hall has one photograph of its deck, with one great seal in the middle, so every room
// looked the same. Here the same photograph is laid out anew for each room: plain stone in the middle, the seal smaller, twice,
// cut by the wall, or broken by a glowing crack. No new pictures: everything is cut from the hall's own deck on a canvas.
// What glows is painted in cyan, as in the photograph: the shader (hall48.ts, roomlife.ts) lights it in the room's colour.
export const FLOOR_KINDS = ['seal', 'nave', 'twin', 'crack', 'half', 'court', 'grate', 'broken'] as const;
export type FloorKind = (typeof FLOOR_KINDS)[number] | 'great';

/** The floor of the n-th room (from 1). A run opens on the great seal; no kind comes twice until all have been seen. */
export function floorOf(n: number, boss: boolean, seed = 0): FloorKind {
  if (boss) return 'great';
  if (n <= 1) return 'seal';
  const K = FLOOR_KINDS.length, i = n - 1, step = [3, 5, 7][Math.abs(seed) % 3]; // each step visits all eight, for eight has no part in common with it
  return FLOOR_KINDS[(i * step) % K];
}

/** Where the seal lies in every deck picture: its middle, and its radius as a part of the width. */
const SEAL = { x: 0.5, y: 0.5, r: 0.416 };
type Pic = CanvasImageSource & { width: number; height: number };

/** Lays a floor of this kind on the canvas. `relief`: the picture is the normal map of the deck, so nothing is painted, only cut. */
export function layFloor(c: CanvasRenderingContext2D, pic: Pic, kind: FloorKind, seed: number, relief = false, calm?: string) {
  const W = c.canvas.width, H = c.canvas.height, pw = pic.width, ph = pic.height;
  let s = (seed * 7919 + 13) % 2147483647; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const line = (y: number) => { if (relief) return; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y * H - W * 0.002, W, W * 0.0045); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, y * H + W * 0.0025, W, W * 0.0015); };
  /** The middle filled with the slabs of the two ends, turned over so the joints do not repeat. */
  const plain = () => {
    c.save(); c.translate(W, 0); c.scale(-1, 1);
    c.drawImage(pic, 0, 0.757 * ph, pw, 0.241 * ph, 0, 0.245 * H, W, 0.255 * H);
    c.drawImage(pic, 0, 0.003 * ph, pw, 0.24 * ph, 0, 0.5 * H, W, 0.255 * H);
    c.restore();
    if (relief) { c.save(); c.globalCompositeOperation = 'difference'; c.fillStyle = '#f00'; c.fillRect(0, 0.245 * H, W, 0.51 * H); c.restore(); } // a turned slab still takes the light from the same side
    line(0.245); line(0.5); line(0.755);
    channel(0.5, 0.24, 0.76);
  };
  /** The lit channel of the middle, laid anywhere. */
  const channel = (x: number, y0: number, y1: number) => { for (let y = y0; y < y1 - 1e-4; y += 0.2) { const h = Math.min(0.2, y1 - y); c.drawImage(pic, 0.488 * pw, 0.02 * ph, 0.024 * pw, h * ph, (x - 0.012) * W, y * H, 0.024 * W, h * H + 1); } };
  const seal = (x: number, y: number, k: number) => {
    const r = SEAL.r * W * k, X = x * W, Y = y * H, q = SEAL.r * pw;
    if (!relief) { c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = W * 0.012; c.shadowOffsetX = c.shadowOffsetY = W * 0.004; c.beginPath(); c.arc(X, Y, r - 1, 0, 7); c.fillStyle = '#000'; c.fill(); c.restore(); }
    c.save(); c.beginPath(); c.arc(X, Y, r, 0, 7); c.clip(); c.drawImage(pic, SEAL.x * pw - q, SEAL.y * ph - q, q * 2, q * 2, X - r, Y - r, r * 2, r * 2); c.restore();
  };
  /** A crack with light deep inside: a wide dark lip, then the light, thin and uneven, with short side cracks. */
  const crack = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
    if (relief) return;
    const run = (ax: number, ay: number, bx: number, by: number, w: number, deep: number) => {
      const N = Math.max(5, Math.round(Math.hypot(bx - ax, by - ay) / (W * 0.045))), nx = -(by - ay), ny = bx - ax, l = Math.hypot(nx, ny) || 1, pts: [number, number, number][] = [];
      for (let i = 0; i <= N; i++) { const t = i / N, o = i && i < N ? (rnd() - 0.5) * W * 0.075 * (deep ? 1 : 0.6) : 0; pts.push([ax + (bx - ax) * t + nx / l * o, ay + (by - ay) * t + ny / l * o, w * (0.35 + 0.65 * Math.sin(Math.PI * (deep ? 0.08 + 0.84 * t : 0.5 + 0.5 * t))) * (0.75 + rnd() * 0.5)]); }
      const shape = (k: number, dx = 0) => { c.beginPath(); pts.forEach(([x, y, q], i) => { const X = x + nx / l * q * k + dx, Y = y + ny / l * q * k + dx; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); for (const [x, y, q] of [...pts].reverse()) c.lineTo(x - nx / l * q * k + dx, y - ny / l * q * k + dx); c.closePath(); };
      c.fillStyle = 'rgba(255,255,255,.13)'; shape(1.25, W * 0.003); c.fill(); c.fillStyle = 'rgba(6,8,12,.4)'; shape(1.5); c.fill(); c.fillStyle = '#07090d'; shape(1); c.fill();
      c.save(); c.shadowColor = 'rgb(5,46,51)'; c.shadowBlur = w; c.fillStyle = 'rgb(9,72,79)'; shape(0.3); c.fill(); c.restore(); // dimmer than the channels: a warning on the floor must stay the brightest line
      if (deep) for (let i = 1; i < N; i++) if (rnd() < 0.6) { const a = Math.atan2(by - ay, bx - ax) + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.7), L = W * (0.06 + rnd() * 0.12); run(pts[i][0], pts[i][1], pts[i][0] + Math.cos(a) * L, pts[i][1] + Math.sin(a) * L, w * 0.42, 0); }
    };
    run(x0 * W, y0 * H, x1 * W, y1 * H, wide * W, 1);
  };
  /** An iron grate over a lit shaft. */
  const grate = (x: number, y: number, w: number, h: number) => {
    if (relief) return; const X = (x - w / 2) * W, Y = y * H - h * W / 2, GW = w * W, GH = h * W, b = W * 0.014;
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(X - 3, Y - 3, GW + 6, GH + 6);
    const fr = c.createLinearGradient(X, Y, X + GW, Y + GH); fr.addColorStop(0, '#6d6a66'); fr.addColorStop(0.5, '#45433f'); fr.addColorStop(1, '#2c2b2a'); c.fillStyle = fr; c.fillRect(X, Y, GW, GH);
    c.fillStyle = '#050709'; c.fillRect(X + b, Y + b, GW - 2 * b, GH - 2 * b);
    c.save(); c.beginPath(); c.rect(X + b, Y + b, GW - 2 * b, GH - 2 * b); c.clip();
    const gl = c.createRadialGradient(X + GW / 2, Y + GH / 2, 0, X + GW / 2, Y + GH / 2, GH * 0.52); gl.addColorStop(0, '#050709'); gl.addColorStop(0.5, 'rgb(4,34,38)'); gl.addColorStop(1, 'rgb(7,56,62)'); c.fillStyle = gl; c.fillRect(X, Y, GW, GH);
    const n = 5, st = (GW - 2 * b) / n, m = 7, sv = (GH - 2 * b) / m, t = b * 0.62;
    for (let i = 1; i < n; i++) { const q = X + b + st * i; c.fillStyle = '#2b2a29'; c.fillRect(q - t / 2, Y, t, GH); c.fillStyle = '#7a766f'; c.fillRect(q - t / 2, Y, t * 0.3, GH); }
    for (let i = 1; i < m; i++) { const q = Y + b + sv * i; c.fillStyle = '#222120'; c.fillRect(X, q - t / 2, GW, t); c.fillStyle = '#87827a'; c.fillRect(X, q - t / 2, GW, t * 0.3); }
    const sh = c.createLinearGradient(0, Y + b, 0, Y + b + GH * 0.3); sh.addColorStop(0, 'rgba(0,0,0,.75)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(X, Y, GW, GH); // sunk into the floor
    c.restore();
    c.fillStyle = '#8d877d'; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.beginPath(); c.arc(X + b / 2 + i * (GW - b), Y + b / 2 + j * (GH - b), b * 0.26, 0, 7); c.fill(); }
  };

  c.clearRect(0, 0, W, H); c.drawImage(pic, 0, 0, W, H);
  const side = seed & 1; const dim = () => { if (!calm || relief) return; c.save(); c.globalCompositeOperation = 'darken'; c.globalAlpha = 0.5; c.fillStyle = calm; c.fillRect(0, 0, W, H); c.restore(); };
  switch (kind) {
    case 'great': for (const x of [0.17, 0.83]) for (const y of [0.14, 0.86]) seal(x, y, 0.3); break;
    case 'seal': break;
    case 'nave': plain(); for (const x of [0.17, 0.83]) { channel(x, 0.06, 0.94); for (const y of [0.2, 0.5, 0.8]) seal(x, y, 0.27); } break;
    case 'twin': plain(); seal(0.5, 0.28, 0.62); seal(0.5, 0.72, 0.62); break;
    case 'crack': plain(); crack(side ? 0.04 : 0.96, 0.2, side ? 0.96 : 0.04, 0.8, 0.0085); break;
    case 'half': plain(); seal(side ? 0 : 1, 0.5, 1.3); break;
    case 'court': plain(); for (const x of [0.25, 0.75]) for (const y of [0.29, 0.71]) seal(x, y, 0.46); break;
    case 'grate': plain(); for (const x of [0.2, 0.8]) for (const y of [0.24, 0.66]) grate(x, y, 0.2, 0.3); break;
    case 'broken': crack(side ? 0.1 : 0.9, 0.34, side ? 0.93 : 0.07, 0.69, 0.0095); break;
  }
  dim();
}
