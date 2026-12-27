import { DragMoveEvent, useDndMonitor } from '@dnd-kit/core'
import { css } from '@emotion/react'
import { GridBoundaries, isMoveItem, Location, MaterialMove } from '@gamepark/rules-api'
import { useCallback, useState } from 'react'
import { useDraggedItem, useLegalMoves, useMaterialContext } from '../../../hooks'
import { getItemLocator, getLocationOriginCss } from '../../../locators'
import { MaterialComponent } from '../MaterialComponent'
import { getBestDropMove } from '../utils/getBestDropMove'

export const DropPreview = ({ boundaries }: { boundaries: GridBoundaries }) => {
  const context = useMaterialContext()
  const legalMoves = useLegalMoves()
  const draggedItem = useDraggedItem()
  const [bestMove, setBestMove] = useState<MaterialMove>()
  const [location, setLocation] = useState<Location>()
  const onDragStart = useCallback(() => setBestMove(undefined), [])
  const onDragMove = useCallback((event: DragMoveEvent) => {
    if (event.over && dataIsLocation(event.over.data.current)) {
      setLocation(event.over.data.current)
    }
    setBestMove(getBestDropMove(event, context, legalMoves))
  }, [context, legalMoves])
  useDndMonitor({ onDragStart, onDragMove })

  // Only show the preview while a drag is actually active: dnd-kit does not always deliver the end of drag events
  // (see DraggedItemProvider), so the best move of the last drag move must not be trusted on its own.
  if (draggedItem && bestMove && isMoveItem(bestMove) && location && context.locators[location.type]?.showDropPreview(bestMove, context)) {
    const type = bestMove.itemType
    const index = bestMove.itemIndex
    const item = context.rules.material(type).getItem(index)
    const futureItem = { ...item, location: { type: location.type, ...bestMove.location } }
    const description = context.material[type]!
    const itemContext = { ...context, type, index, displayIndex: 0 }
    const locator = getItemLocator(futureItem, itemContext)
    return <div css={getLocationOriginCss(boundaries, locator?.getLocationOrigin(futureItem.location, itemContext))}>
      <MaterialComponent type={type} itemIndex={index} displayIndex={0} itemId={item.id} css={previewCss} preview
                         style={{ transform: 'translateZ(5em) ' + description.getItemTransform(futureItem, itemContext).join(' ') }}
      />
    </div>
  }

  return null
}

const previewCss = css`
  position: absolute;
`

function dataIsLocation<P extends number = number, L extends number = number>(data?: Record<string, any>): data is Location<P, L> {
  return typeof data?.type === 'number'
}
