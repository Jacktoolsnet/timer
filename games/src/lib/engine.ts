export const colorSchemes = ['blue','green','orange','red'] as const;
export type ColorScheme = typeof colorSchemes[number];
export const STORAGE_KEY = 'jacktools.games.settings.v1';
