// @ts-nocheck
/**
 * @vitest-environment jsdom
 *
 * Nothing here touches the DOM: the class reaches the css index and the react-client store as it
 * loads, and both expect a document and a window to exist.
 */
import { css } from '@emotion/react'
import { AnimationStep } from '@gamepark/react-client'
import { ItemMoveType, MoveKind } from '@gamepark/rules-api'
import { describe, expect, it, vi } from 'vitest'
import { AnimationBuilder, MaterialGameAnimations } from '../../..'

const move = (...indexes) => ({ kind: MoveKind.ItemMove, type: ItemMoveType.MoveAtOnce, itemType: 1, indexes, location: { type: 2 } })
class Rules {
  constructor(readonly game, readonly client) {}
  material() {
    return { getItem: () => ({ location: {} }) }
  }
}
const action = { playerId: 2 }
const context = { step: AnimationStep.BEFORE_MOVE, action, game: { items: {} }, playerId: 1, Rules, material: {}, locators: {} }

describe('AnimationBuilder', () => {
  describe('duration', () => {
    it('is the same for every move when it is a number', () => {
      const builder = new AnimationBuilder().duration(700)
      expect(builder.durationSeconds).toBe(0.7)
      expect(builder.getDuration(move(0), context)).toBe(0.7)
      expect(builder.getDuration(move(0, 1, 2), context)).toBe(0.7)
    })

    it('can depend on the move and on the state of the game', () => {
      const duration = vi.fn((move) => move.indexes.length * 500)
      const builder = new AnimationBuilder().duration(duration)
      expect(builder.getDuration(move(0), context)).toBe(0.5)
      expect(builder.getDuration(move(0, 1, 2), context)).toBe(1.5)
      const [, { rules, player, action: played }] = duration.mock.lastCall
      expect(rules).toBeInstanceOf(Rules)
      expect(rules.game).toBe(context.game)
      expect(player).toBe(1)
      expect(played).toBe(action)
    })

    it('can skip some of the moves', () => {
      const builder = new AnimationBuilder().duration((move) => (move.indexes.length > 1 ? 500 : 0))
      expect(builder.getDuration(move(0), context)).toBe(0)
      expect(builder.getDuration(move(0, 1), context)).toBe(0.5)
    })

    it('is only spent after the move with postMove', () => {
      const builder = new AnimationBuilder().duration(() => 500).postMove()
      expect(builder.getDuration(move(0), context)).toBe(0)
      expect(builder.getDuration(move(0), { ...context, step: AnimationStep.AFTER_MOVE })).toBe(0.5)
    })

    it('is enough to configure the default animations, even when it depends on the move', () => {
      const animations = new MaterialGameAnimations()
      expect(animations.getAnimationBuilder(move(0), {})).toBeUndefined()
      const defaults = animations.defaults().duration(() => 500)
      expect(defaults.hasDuration).toBe(true)
      expect(animations.getAnimationBuilder(move(0))).toBe(defaults)
    })
  })

  describe('extraCss', () => {
    const base = css`color: red;`
    const extra = css`color: blue;`
    const animation = { move: move(0), duration: 1 }

    it('is added to the animation of an item, and does not replace it', () => {
      const getExtraCss = vi.fn(() => extra)
      const builder = new AnimationBuilder().itemAnimation(() => base).extraCss(getExtraCss)
      expect(builder.getItemAnimation({ index: 0 }, animation, {})).toEqual([base, extra])
      expect(getExtraCss).toHaveBeenCalledWith({ index: 0 }, animation)
    })

    it('leaves the animation as it is when there is nothing to add', () => {
      const builder = new AnimationBuilder().itemAnimation(() => base).extraCss(() => undefined)
      expect(builder.getItemAnimation({ index: 0 }, animation, {})).toBe(base)
    })

    it('does not animate the items that the move leaves alone', () => {
      const getExtraCss = vi.fn(() => extra)
      const builder = new AnimationBuilder().itemAnimation(() => undefined).extraCss(getExtraCss)
      expect(builder.getItemAnimation({ index: 5 }, animation, {})).toBeUndefined()
      expect(getExtraCss).not.toHaveBeenCalled()
    })
  })
})
