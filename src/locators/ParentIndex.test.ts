// @ts-nocheck
/**
 * @vitest-environment jsdom
 */
import { MaterialRules } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
// Through the index of the package: importing the locator first breaks the cycle of its imports
import { CardDescription, Locator, ParentFace, TokenDescription } from '../index'

const Material = { Card: 1, Token: 2 }
const Place = { Row: 1, OnCard: 2 }

class Rules extends MaterialRules {
  rules = {}
  locationsStrategies = {}
}

/** Each card of the row is placed by its index */
class RowLocator extends Locator {
  getCoordinates(_location, context) {
    return { x: context.index * 10, y: 0 }
  }
}

const faceRotations: number[] = []

class Card extends CardDescription {
  image = 'card.jpg'
  getFaceRotation(item, context) {
    faceRotations.push(context.index)
    return super.getFaceRotation(item, context)
  }
}

class Token extends TokenDescription {
  image = 'token.png'
}

const onCard = new Locator({ parentItemType: Material.Card, positionOnParent: { x: 50, y: 50 }, itemParentFace: ParentFace.Front })

const context = {
  type: Material.Token, index: 0, displayIndex: 0, player: 1,
  rules: new Rules({
    players: [1],
    memory: {},
    items: {
      [Material.Card]: [{ location: { type: Place.Row } }, { location: { type: Place.Row } }, { location: { type: Place.Row } }],
      [Material.Token]: [{ location: { type: Place.OnCard, parent: 2 } }]
    }
  }),
  material: { [Material.Card]: new Card(), [Material.Token]: new Token() },
  locators: { [Place.Row]: new RowLocator(), [Place.OnCard]: onCard }
}

describe('an item laid on a parent item', () => {
  it('is placed where its parent is, by the context of the parent', () => {
    faceRotations.length = 0
    const token = context.rules.material(Material.Token).getItem(0)
    const transform = context.material[Material.Token].getItemTransform(token, context).join(' ')
    expect(transform).toContain('translate3d(20em, 0em, 0em)')
    expect(faceRotations.length).toBeGreaterThan(0)
    expect(faceRotations.every(index => index === 2)).toBe(true)
  })
})
