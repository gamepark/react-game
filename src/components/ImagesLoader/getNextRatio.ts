/**
 * What was left of the bar is shared between what has just been loaded and what is left to load.
 * With a total that does not change, it is the same as loaded / total. When it grows, the bar slows down instead of going back.
 */
export const getNextRatio = (ratio: number, loaded: number, left: number) => left > 0 ? ratio + (1 - ratio) * loaded / (loaded + left) : 1
