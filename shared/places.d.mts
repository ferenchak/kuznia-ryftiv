export const SUPPLY: number[];
export const SEED: string;
export function rng(words: string): () => number;
export const hidOf: (t: number, n: number) => string | undefined;
export const countOf: (hid: string, t: number) => number;
export const numbersOf: (hid: string, t: number) => number[];
export const placesText: () => string;
