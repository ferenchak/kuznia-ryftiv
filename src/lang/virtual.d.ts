declare module 'virtual:rf-langs' { export const load: Record<string, () => Promise<{ default: Record<string, string> }>>; }
