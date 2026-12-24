// v53: castings are painted here, off the page's own thread.
import { paint, type Look } from './castpaint';
self.onmessage = (e: MessageEvent<{ id: number; px: ArrayBuffer; W: number; H: number; hid: string; look: Look; kind: 'big' | 'small' | 'face' }>) => {
  const { id, px, W, H, hid, look, kind } = e.data; paint(new Uint8ClampedArray(px), W, H, hid, look, kind);
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage({ id, px }, [px]);
};
