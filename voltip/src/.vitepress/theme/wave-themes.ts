/**
 * What the app's waveform code (theme/wave/, synced from voltip) needs to know about the app's
 * themes: their names and which of them are dark. The sync points its one outside import here.
 */
export type ThemeId = 'light' | 'dark' | 'glass' | 'glass_dark' | 'dawn' | 'dusk' | 'mint' | 'deepsea' | 'warm' | 'graphite';

const DARK: ReadonlySet<ThemeId> = new Set<ThemeId>(['dark', 'glass_dark', 'dusk', 'deepsea', 'graphite']);

export const isDarkTheme = (theme: ThemeId): boolean => DARK.has(theme);
