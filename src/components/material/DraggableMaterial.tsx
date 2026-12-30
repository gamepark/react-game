import { DragMoveEvent, useDndMonitor, useDraggable } from '@dnd-kit/core'
import { css, Interpolation, Theme } from '@emotion/react'
import {
  DisplayedItem,
  GridBoundaries,
  isMoveItem,
  isMoveItemsAtOnce,
  isSelectItem,
  MaterialItem,
  MaterialMove,
  MoveItemsAtOnce,
  XYCoordinates
} from '@gamepark/rules-api'
import { isEqual } from 'es-toolkit'
import { mergeRefs } from 'react-merge-refs'
import React, { forwardRef, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { grabbingCursor, grabCursor } from '../../css'
import { CanUndo, UndoFunction, useDraggedItem } from '../../hooks'
import { useMaterialContextRef, usePlay } from '../../hooks'
import { getItemLocator, getLocationOriginCss, ItemContext, Locator } from '../../locators'
import { combineEventListeners, findIfUnique } from '../../utilities'
import { isPortraitGame } from '../GameProvider/screen/screen'
import { useScale } from './GameTable'
import { useGameTableContext } from './GameTable/GameTableContext'
import { ItemDisplay } from './GameTable/ItemDisplay'
import { isHeldItemDragged } from './GameTable/ItemSensor'
import { ItemMenuWrapper } from './ItemMenuWrapper'
import { MaterialComponentProps } from './MaterialComponent'
import { isDroppedItem } from './utils/isDroppedItem'
import { isPlacedOnItem } from './utils/isPlacedOnItem'
import { useIsAnimating } from './utils/useIsAnimating'

/**
 * Whether the item being dragged has a move of its own to the very place a "move at once" would take it, in
 * which case that group move is not the one the drop will play: {@link DropAreaDescription.getBestDropMove}
 * prefers the single move over the group one, and only falls back to the group when no single move lands on
 * the drop area.
 *
 * Which decides whether the rest of the group follows the drag. A whole team travelling under the pointer and
 * a single piece landing is the drag saying one thing and the drop doing another, and the drag is the one
 * that is wrong: it is a preview, and the drop is what actually happens. So the group only follows when it is
 * really what is about to be played.
 *
 * Games where a bunch is dragged as a bunch are unaffected: their rules offer the group move alone, so there
 * is no single move to shadow it.
 */
function hasOwnMoveTo(move: MoveItemsAtOnce, context: ItemContext, legalMoves: MaterialMove[]): boolean {
  return legalMoves.some(m => isMoveItem(m) && m.itemType === move.itemType && m.itemIndex === context.index && isEqual(m.location, move.location))
}

export type DraggableMaterialProps<M extends number = number> = {
  index: number
  displayIndex: number
  boundaries: GridBoundaries
  isFocused?: boolean
  item: MaterialItem
  disabled: boolean
  /** The locator that displays the item: see {@link MaterialDescription.getLocator} */
  locator?: Locator
  isHeldToDrag?: boolean
  positionDeps: unknown
  legalMoves: MaterialMove[]
  animation?: Interpolation<Theme>
  undo: UndoFunction<MaterialMove>
  canUndo: CanUndo<MaterialMove>
} & MaterialComponentProps<M>

function arePropsEqual(prev: DraggableMaterialProps, next: DraggableMaterialProps) {
  if (prev.type !== next.type || prev.index !== next.index || prev.displayIndex !== next.displayIndex) return false
  if (prev.locator !== next.locator) return false
  // positionDeps === undefined means always recompute
  if (next.positionDeps === undefined) return false
  if (!isEqual(prev.positionDeps, next.positionDeps)) return false
  if (!isEqual(prev.item, next.item)) return false
  if (prev.disabled !== next.disabled) return false
  if (prev.isHeldToDrag !== next.isHeldToDrag) return false
  if (!isEqual(prev.boundaries, next.boundaries)) return false
  if (prev.isFocused !== next.isFocused) return false
  if (prev.legalMoves !== next.legalMoves) return false
  if (prev.highlight !== next.highlight) return false
  if (prev.title !== next.title) return false
  if (prev.animation !== next.animation) return false
  if (prev.undo !== next.undo) return false
  if (prev.canUndo !== next.canUndo) return false
  return true
}

const DraggableMaterialBase = <M extends number = number>(
  { type, index, displayIndex, item, disabled, legalMoves, animation, undo, canUndo, ...props }: DraggableMaterialProps<M>
) => {
  const displayedItem: DisplayedItem = useMemo(() => ({ type, index, displayIndex }), [type, index, displayIndex])
  const { attributes, listeners, transform, setNodeRef } = useDraggable({ id: `${type}_${index}_${displayIndex}`, data: displayedItem, disabled })

  return <DraggableMaterialInner ref={setNodeRef} transform={transform ?? undefined} disabled={disabled}
                                 type={type} index={index} displayIndex={displayIndex} item={item}
                                 legalMoves={legalMoves} animation={animation}
                                 undo={undo} canUndo={canUndo}
                                 {...props} {...attributes}
                                 {...combineEventListeners(listeners ?? {}, props)}/>
}
DraggableMaterialBase.displayName = 'DraggableMaterial'

export const DraggableMaterial = memo(DraggableMaterialBase, arePropsEqual) as <M extends number = number>(props: DraggableMaterialProps<M>) => React.ReactElement | null

type DraggableMaterialInnerProps<M extends number = number> = DraggableMaterialProps<M> & {
  transform?: XYCoordinates
}

const DraggableMaterialInnerBase = forwardRef<HTMLDivElement, DraggableMaterialInnerProps>((
  { highlight, type, index, displayIndex, boundaries, isFocused, transform, disabled, locator: _locator, isHeldToDrag, item, legalMoves, positionDeps, animation: animationProp, undo, canUndo, ...props }: DraggableMaterialInnerProps, ref
) => {
  const context = useMaterialContextRef()
  const { material, rules } = context
  const description = material[type]!
  const itemContext = useMemo(() => ({ ...context, type, index, displayIndex }), [context, type, index, displayIndex])
  const locator = getItemLocator(item, itemContext)
  const play = usePlay()
  const menu = description.getItemMenu(item, itemContext, legalMoves)
  const menuAlwaysVisible = description.isMenuAlwaysVisible(item, itemContext)

  const unselect = useMemo(() => {
    if (item.selected) {
      const predicate = (move: MaterialMove) => isSelectItem(move) && move.itemType === type && move.itemIndex === index && item.selected === (move.quantity ?? true)
      if (canUndo(predicate)) return () => undo(predicate)
    }
  }, [item, itemContext, canUndo, undo])

  const onShortClickMove = useMemo(() => {
    const move = findIfUnique(legalMoves, move => description.canShortClick(move, itemContext))
    if (move !== undefined) return () => play(move)
    const shortClickMove = description.getShortClickMove(itemContext)
    if (shortClickMove) return () => play(shortClickMove)
    const shortClickLocalMove = description.getShortClickLocalMove(itemContext)
    if (shortClickLocalMove) return () => play(shortClickLocalMove, { local: true })
    if (menu && !menuAlwaysVisible) {
      return () => {
        if (item.selected) {
          play(rules.material(type).index(index).unselectItem(), { transient: true })
        } else {
          play(rules.material(type).index(index).selectItem(), { transient: true })
          for (const unselectItem of rules.material(type).selected().unselectItems()) {
            play(unselectItem, { transient: true })
          }
        }
      }
    }
  }, [itemContext, play, legalMoves])

  const onLongClickMove = useMemo(() => {
    if (unselect || onShortClickMove) return
    const move = findIfUnique(legalMoves, move => description.canLongClick(move, itemContext))
    if (move !== undefined) return () => play(move)
  }, [itemContext, play, legalMoves])

  const hadMenu = useRef(!!menu)
  useEffect(() => {
    if (hadMenu.current && !menu && !menuAlwaysVisible && item.selected) {
      play(rules.material(type).index(index).unselectItem(), { transient: true })
    }
    hadMenu.current = !!menu
  }, [!menu])

  const draggedItem = useDraggedItem()
  const draggedItemContext = useMemo<ItemContext | undefined>(() => draggedItem && { ...context, ...draggedItem }, [draggedItem, context])
  const isDraggingParent = useMemo(() => !!item && !!draggedItemContext &&
      (isPlacedOnItem(item, draggedItemContext) || legalMoves.some((move) =>
        isMoveItemsAtOnce(move) && move.itemType === type && move.indexes.includes(index) && move.indexes.includes(draggedItemContext.index)
        && description.canDrag(move, draggedItemContext) && description.canDrag(move, itemContext)
        && !hasOwnMoveTo(move, draggedItemContext, legalMoves)
      ))
    , [item, draggedItemContext, legalMoves])
  const [parentTransform, setParentTransform] = useState<XYCoordinates>()
  transform = transform ?? (isDraggingParent ? parentTransform : undefined)

  // We need to delay a little the default transition removal when dragging starts, otherwise dnd-kit suffers from transform side effect
  // because we opted out from ignoring transform in the configuration (using: "draggable: { measure: getClientRect }")
  const [ignoreTransform, setIgnoreTransform] = useState(true)
  useEffect(() => {
    if (transform) {
      const timeout = setTimeout(() => setIgnoreTransform(false))
      return () => clearTimeout(timeout)
    } else {
      setIgnoreTransform(true)
    }
  }, [!transform])

  const scale = useScale()
  const dragDeltaRef = useRef<XYCoordinates | undefined>(undefined)
  if (transform && !ignoreTransform) {
    dragDeltaRef.current = { x: Math.round(transform.x / scale), y: transform.y ? Math.round(transform.y / scale) : 0 }
  }

  const isDropped = useMemo(() => isDroppedItem(itemContext), [itemContext])
  const applyTransform = isDropped || isDraggingParent || (!disabled && !ignoreTransform)
  if (!applyTransform) dragDeltaRef.current = undefined
  // A held item is lifted over everything. Once dropped, it may stay where it was released until a move takes it
  // away - or for good, when the move played is not moving it - so it goes down to a lift that keeps it over what
  // it lies on, but under the menus of the items around it (lifted by 15em, see ItemMenuWrapper).
  const dragTransform = dragDeltaRef.current
    && `translate3d(${dragDeltaRef.current.x}px, ${dragDeltaRef.current.y}px, ${transform ? draggedItemLift : droppedItemLift}em)`
  const animation = animationProp

  const animating = useIsAnimating(!!animation)

  const onDragStart = useCallback(() => setParentTransform(undefined), [])
  const onDragMove = useCallback((event: DragMoveEvent) => isDraggingParent && setParentTransform(event.delta), [isDraggingParent])
  useDndMonitor({ onDragStart, onDragMove })

  // When the player turns their phone, everything takes its new place at once instead of sliding across the screen
  const { screen } = context
  const shownScreen = useRef(screen)
  const isTurned = shownScreen.current !== screen
  useEffect(() => {
    shownScreen.current = screen
  }, [screen])

  // Two fingers zoom the page from anywhere, also from an item that one finger drags. Only for the games that play in portrait
  const { zoom: hasTableZoom } = useGameTableContext()
  const canPinchPage = isPortraitGame() && !hasTableZoom

  // A finger that slides on an item to hold scrolls what is under it. Once the item is taken, only this listener can keep the browser
  // from scrolling. It is there before the finger comes: Safari ignores the ones added during the gesture
  const itemRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = itemRef.current
    if (!isHeldToDrag || !element) return
    const onTouchMove = (event: TouchEvent) => {
      if (isHeldItemDragged() && event.cancelable) event.preventDefault()
    }
    element.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => element.removeEventListener('touchmove', onTouchMove)
  }, [isHeldToDrag])
  const refs = useMemo(() => mergeRefs([ref, itemRef]), [ref])

  const locationOriginCss = getLocationOriginCss(boundaries, locator?.getLocationOrigin(item.location, itemContext))

  return <>
    <ItemDisplay ref={refs} type={type} index={index} displayIndex={displayIndex} item={item}
                 isFocused={isFocused}
                 css={[
                   locationOriginCss,
                   !applyTransform && !animating && !isTurned && transformTransition,
                   !disabled && getTouchAction(canPinchPage, isHeldToDrag),
                   !disabled && (transform ? grabbingCursor : grabCursor),
                   animationWrapperCss
                 ]}
                 dragTransform={applyTransform ? dragTransform : undefined}
                 animation={animation}
                 highlight={highlight ?? (!draggedItem && (!disabled || onShortClickMove !== undefined || onLongClickMove !== undefined))}
                 data-held-to-drag={isHeldToDrag || undefined}
                 {...props}
                 onShortClick={unselect ?? onShortClickMove} onLongClick={onLongClickMove}/>
    {!animation && menu && (menuAlwaysVisible || item.selected) &&
      <ItemMenuWrapper item={item} itemContext={itemContext} description={description} {...props} css={locationOriginCss}>{menu}</ItemMenuWrapper>
    }
  </>
})
DraggableMaterialInnerBase.displayName = 'DraggableMaterialInner'

const DraggableMaterialInner = memo(DraggableMaterialInnerBase)

const draggedItemLift = 20
const droppedItemLift = 5

const animationWrapperCss = css`
  transform-style: preserve-3d;

  > * {
    position: absolute;
  }
`

const noTouchAction = css`
  touch-action: none;
`

const pinchTouchAction = css`
  touch-action: pinch-zoom;
`

const panTouchAction = css`
  touch-action: pan-x pan-y;
`

const panAndPinchTouchAction = css`
  touch-action: pan-x pan-y pinch-zoom;
`

const getTouchAction = (canPinchPage: boolean, isHeldToDrag?: boolean) => isHeldToDrag
  ? canPinchPage ? panAndPinchTouchAction : panTouchAction
  : canPinchPage ? pinchTouchAction : noTouchAction

const transformTransition = css`
  > * {
    transition: transform var(--gp-layout-duration, 0.2s) ease-in-out;
  }
`

export function dataIsDisplayedItem<M extends number = number>(data?: Record<string, any>): data is DisplayedItem<M> {
  return typeof data?.type === 'number' && typeof data?.index === 'number' && typeof data?.displayIndex === 'number'
}
