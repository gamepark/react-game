/** The size the table is drawn at, unless the game or the screen asks for another one: 1em of the table is 5% of the height of the screen */
export const defaultTableFontSize = 5

/** How many times larger than it is first seen the table is drawn at most on a touch screen, unless the game asks for more */
const maxTouchDrawnScale = 2.5

export const isTouchScreen = () => window.matchMedia('(pointer: coarse)').matches

/**
 * The size of the table when the game does not choose it (see {@link GameTableProps.tableFontSize}).
 * A phone does not tell how much memory it has, and Safari closes the page when it runs out of it. The higher the table, the larger it is
 * drawn compared to what is first seen: a vertical one would be 6 times larger, so 36 times the memory of the screen.
 *
 * @param seenFontSize The size at which the whole table fits the screen
 */
export const getDefaultTableFontSize = (seenFontSize: number, isTouch: boolean) =>
  isTouch ? Math.min(defaultTableFontSize, seenFontSize * maxTouchDrawnScale) : defaultTableFontSize

/**
 * The scales are relative to the size the table is drawn at. The ones of the games (the focus of a tutorial, the steps of the zoom buttons)
 * were chosen for {@link defaultTableFontSize}: on a table the framework draws smaller, they are multiplied by this to show the same thing.
 */
export const getScaleUnit = (tableFontSize: number, isChosenByGame: boolean) => (isChosenByGame ? 1 : defaultTableFontSize / tableFontSize)
