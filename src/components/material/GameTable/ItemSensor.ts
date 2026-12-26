import { PointerSensor, PointerSensorOptions, PointerSensorProps } from '@dnd-kit/core'
import { DisplayedItem } from '@gamepark/rules-api'
import { dataIsDisplayedItem } from '../DraggableMaterial'

export type ItemSensorOptions = PointerSensorOptions & {
  /** Asked when a finger touches an item, see {@link MaterialDescription.isHeldToDrag} */
  isHeldToDrag: (item: DisplayedItem) => boolean
}

/** A move beyond the tolerance (px) before the end of the delay (ms) leaves the item where it is: the finger slides */
const holdConstraint = { delay: 200, tolerance: 5 }

/** Takes an item as soon as the pointer moves, or once the finger has been held still for the items that ask for it */
export class ItemSensor extends PointerSensor {
  constructor(props: PointerSensorProps) {
    super(isHeld(props) ? { ...props, options: { ...props.options, activationConstraint: holdConstraint } } : props)
  }
}

const isHeld = ({ event, active, context, options }: PointerSensorProps) => {
  if ((event as PointerEvent).pointerType !== 'touch') return false
  const item = context.current.draggableNodes.get(active)?.data.current
  return dataIsDisplayedItem(item) && (options as ItemSensorOptions).isHeldToDrag(item)
}
