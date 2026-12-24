// v53: the guild's chronicle, written only from things that happened (owner of this file: story-events). For now a stand-in with the final shape.
export type Deedline = 'drawn' | 'burned' | 'flame' | 'risen' | 'floor' | 'duel' | 'letter' | 'road' | 'post' | 'hired';
/** Notes one true event; the words are written by the chronicle. */
export function note(_kind: Deedline, _who?: { name: string; born?: { t: number; n: number } }, _more?: Record<string, string | number>) { /* story-events */ }
