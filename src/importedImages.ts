/** Where the images imported by the game tell their address: see preloadImages in vite.ts. No import here, as Vite reads this file with Node */
export const importedImagesKey = '__GAMEPARK_IMAGES__'

/** The images imported by the game. Empty without the Vite plugin. An image written inside the code has nothing to load */
export const getImportedImages = (): string[] =>
  [...((globalThis as any)[importedImagesKey] as Set<unknown> | undefined ?? [])]
    .filter((image): image is string => typeof image === 'string' && !image.startsWith('data:'))
