// v158: floors went from 20 rooms to 50. Once: a cleared floor stays cleared, any other best room stands 2.5 times as far; each new chest
// whose worth lay in an old one that was taken counts as taken; two of the three near misses a floor asked for were worth one of today's two.
import { REACH_TIMES } from './rooms';
const NOW: Record<string, number[]> = { 5: [5, 10], 10: [20], 15: [30], 20: [40, 50] };
interface Hold { r158?: boolean; rooms?: Record<number, number>; ms?: string[]; r8?: Record<number, number> }
export function toFifty(h: Hold) {
  if (h.r158) return; h.r158 = true;
  for (const k of Object.keys(h.rooms ?? {})) { const v = h.rooms![+k] ?? 0; h.rooms![+k] = v >= 20 ? 50 : Math.floor(v * 2.5); }
  h.ms = [...new Set((h.ms ?? []).flatMap(id => { const [d, at] = id.split(':'); return (NOW[at] ?? []).map(a => `${d}:${a}`); }))];
  for (const k of Object.keys(h.r8 ?? {})) h.r8![+k] = Math.min(REACH_TIMES, Math.round((h.r8![+k] ?? 0) * 2 / 3));
}
