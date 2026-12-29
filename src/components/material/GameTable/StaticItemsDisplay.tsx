import { css, Interpolation, Theme } from '@emotion/react'
import { GridBoundaries, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { isEqual } from 'es-toolkit'
import { memo, useRef } from 'react'
import { MaterialContextRefContext, useLegalMoves, useMaterialContext, useMaterialContextRef } from '../../../hooks'
import { getItemLocator, getLocationOriginCss } from '../../../locators'
import { Screen } from '../../GameProvider'
import { getDisplayedView, getGameView, layoutTransition } from '../../view'
import { ItemMenuWrapper } from '../ItemMenuWrapper'
import { MaterialDescription } from '../MaterialDescription'
import { StaticItem, useFocusContext } from './focus'
import { ItemDisplay } from './ItemDisplay'

export const StaticItemsDisplay = ({ boundaries }: { boundaries: GridBoundaries }) => {
  const material = useMaterialContext().material
  return <>
    {Object.entries(material).map(([stringType, description]) =>
      description && <StaticItemsTypeDisplay key={stringType} type={parseInt(stringType)} description={description} boundaries={boundaries}/>
    )}
  </>
}

type StaticItemsTypeDisplayProps = {
  type: number
  description: MaterialDescription
  boundaries: GridBoundaries
  css?: Interpolation<Theme>
}

const StaticItemsTypeDisplay = ({ description, ...props }: StaticItemsTypeDisplayProps) => {
  const context = useMaterialContext()
  const contextRef = useRef(context)
  contextRef.current = context
  const legalMoves = useLegalMoves<MaterialMove>()
  // Static items are memoized on their legalMoves reference. Once the game is over, useLegalMoves collapses to a
  // stable EMPTY_MOVES constant, so legalMoves stops changing reference exactly when the displayed state reaches
  // isOver(). Passing isOver() (from the displayed/animated rules state) gives such items a re-render signal at the
  // game-over transition, so getLocations that depend on isOver() (e.g. an end-of-game score sheet) get recomputed.
  const gameOver = context.rules?.isOver() ?? false
  return <MaterialContextRefContext.Provider value={contextRef}>
    {description.getStaticItems(context).map((item, index) => {
      return [...Array(item.quantity ?? 1)].map((_, displayIndex) => {
        const locator = getItemLocator(item, { ...context, type: props.type, index, displayIndex })
        // Without a locator, nothing can move the item. undefined is kept for the locators that opt out of the optimization.
        const positionDeps = locator ? locator.getFullPositionDependencies(item.location, context) : {}
        return <StaticItemDisplay key={`${index}_${displayIndex}`} description={description} index={index} displayIndex={displayIndex} item={item}
                                  legalMoves={legalMoves} gameOver={gameOver} screen={context.screen}
                                  view={context.rules && getDisplayedView(context.rules)} gameView={context.rules && getGameView(context.rules)}
                                  positionDeps={positionDeps} {...props}/>
      })
    })}
  </MaterialContextRefContext.Provider>
}

type StaticItemDisplayProps = StaticItemsTypeDisplayProps & {
  index: number
  displayIndex: number
  item: MaterialItem
  boundaries: GridBoundaries
  legalMoves: MaterialMove[]
  gameOver: boolean
  screen?: Screen
  /** A static item can be somewhere else when the table shows another view */
  view?: number
  /** The view the game asks for, that the player may not look at */
  gameView?: number
  /** What the position depends on, see Locator.getPositionDependencies */
  positionDeps: unknown
}

const StaticItemDisplayBase = ({ type, description, index, displayIndex, item, boundaries, legalMoves, gameOver, screen, view: _view, gameView: _gameView, positionDeps: _positionDeps, ...props }: StaticItemDisplayProps) => {
  const context = useMaterialContextRef()
  const { focus } = useFocusContext()
  const isFocused = focus && getStaticItemsOfType(focus.staticItems, type).some(focusedItem => isEqual(focusedItem, item))
  const itemContext = { ...context, type, index, displayIndex }
  const locator = getItemLocator(item, itemContext)
  const menu = description.getItemMenu(item, itemContext, legalMoves)
  const locationOriginCss = getLocationOriginCss(boundaries, locator?.getLocationOrigin(item.location, context))
  return <>
    <ItemDisplay type={type} index={index} displayIndex={displayIndex} item={item}
                 isFocused={isFocused} highlight={description.highlight(item, itemContext)}
                 css={[transitionCss, locationOriginCss]}
                 {...props}/>
    {menu && <ItemMenuWrapper item={item} itemContext={itemContext} description={description} css={locationOriginCss} {...props}>{menu}</ItemMenuWrapper>}
  </>
}
StaticItemDisplayBase.displayName = 'StaticItemDisplay'

/** In a game with several views, a static item moves with the other pieces, see useViewTransition. Otherwise, it has no transition. */
const transitionCss = css`
  > * {
    transition: ${layoutTransition(['transform'], '0s')};
  }
`

const StaticItemDisplay = memo(StaticItemDisplayBase, (prev, next) => {
  if (prev.type !== next.type || prev.index !== next.index || prev.displayIndex !== next.displayIndex) return false
  if (!isEqual(prev.item, next.item)) return false
  if (!isEqual(prev.boundaries, next.boundaries)) return false
  if (prev.legalMoves !== next.legalMoves) return false
  if (prev.gameOver !== next.gameOver) return false
  if (prev.screen !== next.screen) return false
  if (prev.view !== next.view || prev.gameView !== next.gameView) return false
  // positionDeps === undefined means always recompute
  if (next.positionDeps === undefined) return false
  if (!isEqual(prev.positionDeps, next.positionDeps)) return false
  return true
})

function getStaticItemsOfType<P extends number = number, M extends number = number, L extends number = number>(
  staticItems: StaticItem<P, M, L>[] | Partial<Record<M, MaterialItem<P, L>[]>>, type: M
): MaterialItem<P, L>[] {
  if (Array.isArray(staticItems)) {
    return staticItems.filter(s => s.type === type).map(s => s.item)
  } else {
    return staticItems[type] ?? []
  }
}
