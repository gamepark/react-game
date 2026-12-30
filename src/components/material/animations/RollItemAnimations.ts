import { Interpolation, Theme } from '@emotion/react'
import { Animation } from '@gamepark/react-client'
import { isRoll, MaterialRulesCreator, RollItem, RollItemsAtOnce } from '@gamepark/rules-api'
import { ItemContext } from '../../../locators'
import { ItemAnimations } from './ItemAnimations'
import { MaterialGameAnimationContext } from './MaterialGameAnimations'
import { transformItem } from './transformItem.util'

/** An item that rolls, or several items rolling together: each one spins to its own result */
export class RollItemAnimations<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>
  extends ItemAnimations<P, M, L, R, V> {

  constructor(private duration = 1) {
    super()
  }

  override getPreDuration(_move: RollItem<P, M, L> | RollItemsAtOnce<P, M, L>, _context: MaterialGameAnimationContext<P, M, L, R, V>): number {
    return this.duration
  }

  getItemAnimation(context: ItemContext<P, M, L, R, V>, animation: Animation<RollItem<P, M, L> | RollItemsAtOnce<P, M, L>>): Interpolation<Theme> {
    const { move } = animation
    if (move.itemType !== context.type) return
    if (isRoll(move) ? move.itemIndex === context.index : move.indexes.includes(context.index)) {
      return this.getRolledItemAnimation(context, animation)
    }
  }

  getRolledItemAnimation(context: ItemContext<P, M, L, R, V>, animation: Animation<RollItem<P, M, L> | RollItemsAtOnce<P, M, L>>): Interpolation<Theme> {
    const { type, rules, material, player, index } = context
    const description = material[type]
    const Rules = rules.constructor as MaterialRulesCreator<P, M, L, R, V>
    const futureRules = new Rules(JSON.parse(JSON.stringify(rules.game)), { player })
    futureRules.mutator(type).applyMove(animation.move)
    const futureItem = futureRules.material(type).getItem(index)!
    const sourceTransforms = transformItem(context)
    const futureTransforms = description?.getItemTransform(futureItem, context) ?? []
    addMissingOperations(sourceTransforms, futureTransforms)
    const sourceTransform = [...sourceTransforms, 'rotate3d(-1, -1, 0, 0)'].join(' ')
    const futureTransform = [...futureTransforms, 'rotate3d(-1, -1, 0, 1800deg)'].join(' ')
    const animationKeyframes = this.getTransformKeyframes(sourceTransform, futureTransform, animation, context)
    return description?.getAnimationCss(animationKeyframes, animation.duration)
  }
}

/**
 * For dice to rotate multiple time, the transform before and after must have exactly the same number of operations in the same order
 */
function addMissingOperations(transforms1: string[], transforms2: string[]) {
  let i = 0
  while (i < transforms1.length || i < transforms2.length) {
    if (!transforms1[i]) {
      transforms1.push(getNeutralTransform(transforms2[i]))
    } else if (!transforms2[i]) {
      transforms2.push(getNeutralTransform(transforms1[i]))
    } else if (!isSimilarTransform(transforms1[i], transforms2[i])) {
      if (transforms1.length < transforms2.length) {
        transforms1.splice(i, 0, getNeutralTransform(transforms2[i]))
      } else {
        transforms2.splice(i, 0, getNeutralTransform(transforms1[i]))
      }
    }
    i++
  }
}

function getNeutralTransform(transform: string) {
  if (transform.startsWith('rotate')) {
    return 'rotate(0)'
  } else if (transform.startsWith('translate')) {
    return 'translate(0)'
  } else if (transform.startsWith('scale')) {
    return 'scale(0)'
  } else {
    console.warn(`Unexpected operation to get neutral transform from: ${transform}`)
    return ''
  }
}

function isSimilarTransform(transform1: string, transform2: string) {
  return ['rotate', 'translate', 'scale'].some(instruction => transform1.startsWith(instruction) && transform2.startsWith(instruction))
}
