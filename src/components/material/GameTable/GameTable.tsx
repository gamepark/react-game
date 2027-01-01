import { CollisionDetection, DndContext, DragEndEvent, getClientRect, useSensor, useSensors } from '@dnd-kit/core'
import { snapCenterToCursor } from '@dnd-kit/modifiers'
import { css, Global } from '@emotion/react'
import { DisplayedItem, isMoveItemsAtOnce, MaterialMoveBuilder } from '@gamepark/rules-api'
import { CSSProperties, FC, HTMLAttributes, ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
import { ReactZoomPanPinchContentRef, TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'
import { fontSizeCss, perspectiveCss } from '../../../css'
import { useDraggedItem, useLegalMoves, useMaterialContext, usePlay } from '../../../hooks'
import { useScreen } from '../../../hooks/useScreen'
import { getItemFromContext } from '../../../locators'
import { calculateBounds, getMouseBoundedPosition } from '../../../utilities/zoom-pan-pinch'
import { useViewTransition, ViewChangeProvider } from '../../view'
import { dataIsDisplayedItem } from '../DraggableMaterial'
import { getBestDropMove } from '../utils/getBestDropMove'
import { DraggedItemProvider } from './DraggedItemProvider'
import { getDefaultTableFontSize, getScaleUnit, isTouchScreen } from './drawnSize'
import { fitBoundaries } from './fitBoundaries'
import { GameMaterialDisplay } from './GameMaterialDisplay'
import { GameTableContext } from './GameTableContext'
import { ItemSensor } from './ItemSensor'
import { measureAtRest } from './measureAtRest'
import { NoZoomScaleProvider, ZoomScaleProvider } from './ScaleContext'
import { useWindowRatio } from './useWindowRatio'
import dropItemMove = MaterialMoveBuilder.dropItemMove

export type GameTableProps = {
  collisionAlgorithm?: CollisionDetection
  snapToCenter?: boolean
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  /**
   * The table gets wider or higher until it fills the window, whatever its shape: `xMin`, `xMax`, `yMin` and `yMax` are then the least it needs.
   * It grows as much on both sides, so that everything stays where it is around the center. What must follow an edge says it in its locator:
   * `locationOrigin = { x: OriginType.Center, y: OriginType.Max }` counts its coordinates from the bottom (see {@link Locator.locationOrigin}).
   *
   * What the game draws itself in the table is placed from its top left corner, which moves: {@link useGameTableContext} gives the real boundaries.
   */
  fitToScreen?: boolean
  perspective?: number
  margin?: { left: number, top: number, right: number, bottom: number }
  /**
   * The size the table is drawn at when it can be zoomed, in percents of the height of the screen: it is then shrunk to fit the screen.
   * Drawn larger, it stays sharp when it is zoomed and where a locator enlarges the pieces: Safari and Firefox only stretch what is drawn.
   * But it takes the memory of this size all the time, which a phone may not have.
   * By default 5, and on a touch screen no more than 2.5 times the size the table is first seen at.
   * A game that gives it chooses it for every screen: small for a phone is blurred on a computer.
   */
  tableFontSize?: number
  verticalCenter?: boolean
  zoom?: boolean
  /**
   * How many times larger than the whole table the zoom can go. By default, up to the size the table is drawn at (see tableFontSize).
   * On a phone, draw the table at the size it is first seen, and zoom from there: a table drawn larger takes the memory of its largest
   * size all the time, and Safari closes the page when it runs out of it. The pieces get less sharp as they grow.
   */
  maxZoom?: number
  /** What changes when the screen is held vertically. Used by the games that play in portrait (see {@link GameContext.portrait}) */
  portrait?: Partial<TableDimensions>
} & HTMLAttributes<HTMLDivElement>

/** The props of the table a portrait layout can change */
export type TableDimensions = Pick<GameTableProps, 'xMin' | 'xMax' | 'yMin' | 'yMax' | 'fitToScreen' | 'margin' | 'tableFontSize' | 'verticalCenter' | 'zoom' | 'maxZoom'>

type Margin = NonNullable<GameTableProps['margin']>

const defaultMargin: Margin = { left: 0, right: 0, top: 7, bottom: 0 }
const wheel = { step: 0.05 }
const doubleClick = { disabled: true }
const dragConstraint = { distance: 2 }
const measuring = { draggable: { measure: measureAtRest }, droppable: { measure: getClientRect } }
const enabledPanning = { disabled: false }
const disabledPanning = { disabled: true }

/**
 * The GameTable renders the DndContext, so it cannot read the dragged item itself: this reads it from inside.
 */
const DraggingState = ({ children }: { children: (dragging: boolean) => ReactNode }) => children(useDraggedItem() !== undefined)

export const GameTable: FC<GameTableProps> = ({ portrait, ...tableProps }) => {
  const isPortrait = useScreen().orientation === 'portrait'
  const {
    collisionAlgorithm,
    snapToCenter = true,
    perspective,
    xMin: minX,
    xMax: maxX,
    yMin: minY,
    yMax: maxY,
    fitToScreen = false,
    margin = defaultMargin,
    tableFontSize: chosenFontSize,
    verticalCenter,
    zoom,
    maxZoom,
    children,
    ...props
  }: Omit<GameTableProps, 'portrait'> = isPortrait ? { ...tableProps, ...portrait } : tableProps
  // Dimensions calculations
  const windowRatio = useWindowRatio(fitToScreen)
  const needed = { xMin: minX, xMax: maxX, yMin: minY, yMax: maxY }
  const { xMin, xMax, yMin, yMax } = windowRatio === undefined ? needed : fitBoundaries(needed, windowRatio, margin)
  const tableWidth = xMax - xMin
  const tableHeight = yMax - yMin
  const hm = margin.left + margin.right
  const vm = margin.top + margin.bottom
  const ratio = tableWidth / tableHeight
  const ratioWithMargins = ((100 - vm) * ratio + hm) / 100

  // Scale calculations
  const seenFontSize = (100 - vm) / tableHeight
  const isTouch = useMemo(isTouchScreen, [])
  const tableFontSize = chosenFontSize ?? getDefaultTableFontSize(seenFontSize, isTouch)
  const scaleUnit = getScaleUnit(tableFontSize, chosenFontSize !== undefined)
  const minScale = seenFontSize / tableFontSize
  const maxScale = maxZoom !== undefined ? minScale * maxZoom : Math.max(scaleUnit, minScale > 0.9 ? minScale : 1)
  const enableZoom = zoom ?? minScale < 0.9

  // Drag & drop
  const context = useMaterialContext()
  const contextRef = useRef(context)
  useEffect(() => {
    contextRef.current = context
  }, [context])
  // Asked when an item is touched, with the state of that moment: nothing renders for it
  const sensorOptions = useMemo(() => ({
    activationConstraint: dragConstraint,
    isHeldToDrag: (displayedItem: DisplayedItem) => {
      const itemContext = { ...contextRef.current, ...displayedItem }
      return itemContext.material[displayedItem.type]?.isHeldToDrag(getItemFromContext(itemContext), itemContext) ?? false
    }
  }), [])
  const sensors = useSensors(useSensor(ItemSensor, sensorOptions))
  const play = usePlay()
  const legalMoves = useLegalMoves()

  const onDragEnd = useCallback((event: DragEndEvent) => {
    const move = getBestDropMove(event, context, legalMoves)
    if (move !== undefined) {
      if (isMoveItemsAtOnce(move)) {
        for (const index of move.indexes) {
          play(dropItemMove(move.itemType, index, 0), { transient: true })
        }
      } else if (dataIsDisplayedItem(event.active.data.current)) {
        const item = event.active.data.current
        const { type, index, displayIndex } = item
        play(dropItemMove(type, index, displayIndex), { transient: true })
      }
      play(move)
    }
  }, [context, play, legalMoves])

  // Zoom resize handler
  const zoomRef = useRef<ReactZoomPanPinchContentRef>(null)
  useEffect(() => {
    if (!enableZoom) return
    const handler = () => {
      const zoomPanPinch = zoomRef.current?.instance
      if (!zoomPanPinch?.bounds) return
      const { positionX, positionY, scale } = zoomPanPinch.state
      const bounds = calculateBounds(zoomPanPinch, scale)
      const { x, y } = getMouseBoundedPosition(positionX, positionY, bounds, true, 0, 0, zoomPanPinch.wrapperComponent)
      zoomPanPinch.setState(scale, x, y)
    }
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [enableZoom])

  // Another table when the player turns their phone: it is seen whole again
  // A vertical table can also change height with the screen, like the ones that fit to it: when it was seen whole, it stays so
  const shown = useRef({ isPortrait, minScale, tableFontSize })
  useEffect(() => {
    const previous = shown.current
    shown.current = { isPortrait, minScale, tableFontSize }
    if (!zoomRef.current) return
    const isTurned = previous.isPortrait !== isPortrait
    const isResized = (isPortrait || fitToScreen) && (previous.minScale !== minScale || previous.tableFontSize !== tableFontSize)
    const wasSeenWhole = zoomRef.current.instance.state.scale <= Math.max(previous.minScale, minScale) * 1.001
    if (isTurned || (isResized && wasSeenWhole)) zoomRef.current.centerView(minScale, 0)
  }, [isPortrait, fitToScreen, minScale, tableFontSize])

  // When in-app zoom is enabled, disable native zoom; otherwise allow pinch-to-zoom
  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]')
    if (!viewport) return
    if (enableZoom) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no')
    } else {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0')
    }
    if (enableZoom) return
    const handler = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault()
    }
    document.addEventListener('wheel', handler, { passive: false })
    return () => document.removeEventListener('wheel', handler)
  }, [enableZoom])

  const viewTransition = useViewTransition()

  // Memoized values
  const wrapperStyle = useMemo(() => getWrapperStyle(margin, vm, hm, ratio, verticalCenter), [margin, vm, hm, ratio, verticalCenter])
  const modifiers = useMemo(() => snapToCenter ? [snapCenterToCursor] : undefined, [snapToCenter])
  const boundaries = useMemo(() => ({ xMin, xMax, yMin, yMax }), [xMin, xMax, yMin, yMax])
  const contextValue = useMemo(() => ({ zoom: enableZoom, boundaries, scaleUnit }), [enableZoom, boundaries, scaleUnit])

  // `centerZoomedOut` below keeps the free space split evenly on both sides once the table is smaller than the
  // wrapper, which happens on every screen wider than the table ratio. Without it, react-zoom-pan-pinch v4 gives
  // the whole slack to the right (bounds [0, diff] instead of [diff/2, diff/2]), and `disablePadding` then pins the
  // position to 0, so the table sticks to the left edge. v3 centered by default: this restores that behaviour.
  const tableContent = (
    <div css={[
      tableCss(tableWidth, tableHeight),
      enableZoom ? fontSizeCss(tableFontSize) : noZoomTableCss(tableWidth, tableHeight, vm, hm),
      perspective && perspectiveCss(perspective)
    ]} {...props} style={{ ...props.style, ...viewTransition.style }}>
      <ViewChangeProvider value={viewTransition.change}>
        <GameMaterialDisplay boundaries={boundaries}>
          {children}
        </GameMaterialDisplay>
      </ViewChangeProvider>
    </div>
  )

  return (
    <GameTableContext.Provider value={contextValue}>
      <DndContext collisionDetection={collisionAlgorithm} measuring={measuring}
                  modifiers={modifiers} sensors={sensors} onDragEnd={onDragEnd}>
        <DraggedItemProvider>
          <Global styles={[ratioFontSize(ratioWithMargins), !enableZoom && nativeZoomCss]}/>
          {enableZoom ? (
            <DraggingState>{dragging =>
              <TransformWrapper ref={zoomRef} minScale={minScale} maxScale={maxScale} initialScale={minScale}
                                centerOnInit={true} centerZoomedOut={true} wheel={wheel} smooth={false}
                                panning={dragging ? disabledPanning : enabledPanning}
                                disablePadding doubleClick={doubleClick}>
                <TransformComponent wrapperClass="wrapperClass" wrapperStyle={wrapperStyle} contentStyle={contentStyle}>
                  <ZoomScaleProvider>
                    {tableContent}
                  </ZoomScaleProvider>
                </TransformComponent>
              </TransformWrapper>
            }</DraggingState>
          ) : (
            <div className="wrapperClass" css={noZoomContainerCss} style={wrapperStyle}>
              <NoZoomScaleProvider>
                {tableContent}
              </NoZoomScaleProvider>
            </div>
          )}
        </DraggedItemProvider>
      </DndContext>
    </GameTableContext.Provider>
  )
}

/**
 * The place of the table in the page, given as an inline style: react-zoom-pan-pinch adds its own stylesheet for the
 * wrapper (position: relative, width and height: fit-content, overflow: hidden) when it mounts, so after the
 * stylesheets of the page, and a rule of the same weight written here would lose against it.
 */
const getWrapperStyle = (margin: Margin, vm: number, hm: number, ratio: number, verticalCenter?: boolean): CSSProperties => ({
  position: 'absolute',
  margin: `${margin.top}em ${margin.right}em ${margin.bottom}em ${margin.left}em`,
  transformStyle: 'preserve-3d',
  height: verticalCenter ? `calc(100% - ${vm}em)` : `min(100% - ${vm}em, (100dvw - ${hm}em) / ${ratio})`,
  width: `calc(100dvw - ${hm}em)`,
  overflow: 'visible'
})

const contentStyle: CSSProperties = { transformStyle: 'preserve-3d' }

const ratioFontSize = (ratio: number) => css`
  body {
    font-size: 1vh;
    font-size: 1dvh;
    @media (max-aspect-ratio: ${ratio}/1) {
      font-size: calc(1vw / ${ratio});
      font-size: calc(1dvw / ${ratio});
    }
  }
`

const tableCss = (width: number, height: number) => css`
  transform-style: preserve-3d;
  width: ${width}em;
  height: ${height}em;
`

const nativeZoomCss = css`
  #root {
    touch-action: pinch-zoom;
  }
`

const noZoomContainerCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
`

const noZoomTableCss = (tableWidth: number, tableHeight: number, vm: number, hm: number) => {
  const heightBasedFontSize = (100 - vm) / tableHeight
  return css`
    font-size: min(${heightBasedFontSize}dvh, calc((100dvw - ${hm}dvh) / ${tableWidth}));
  `
}
