// @ts-nocheck
/**
 * @vitest-environment jsdom
 */
import { MaterialRules } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
// Through the index of the package: importing the locator first breaks the cycle of its imports
import { CardDescription, getItemLocator, Locator, MoveItemAnimations, TokenDescription } from '../../index'

const Material = { Card: 1, Token: 2 }
const Place = { Army: 1, Discard: 2, OnCard: 3 }

class Rules extends MaterialRules {
  rules = {}
  locationsStrategies = {}
}

const army = new Locator({ coordinates: { x: -10, y: 0 } })
const discard = new Locator({ coordinates: { x: 50, y: 0 } })
const panel = new Locator({ coordinates: { x: 0, y: 30 } })
const onCard = new Locator({ parentItemType: Material.Card, positionOnParent: { x: 50, y: 50 } })

/** The second card of the army is on a panel, for a while */
class SpreadCards extends CardDescription {
  image = 'card.jpg'
  getLocator(item, context) {
    return context.index === 1 && item.location.type === Place.Army ? panel : super.getLocator(item, context)
  }
}

class Token extends TokenDescription {
  image = 'token.png'
}

const contextOf = (type: number, index: number) => ({
  type, index, displayIndex: 0, player: 1,
  rules: new Rules({
    players: [1],
    memory: {},
    items: {
      [Material.Card]: [{ location: { type: Place.Army } }, { location: { type: Place.Army } }],
      [Material.Token]: [{ location: { type: Place.OnCard, parent: 0 } }, { location: { type: Place.OnCard, parent: 1 } }]
    }
  }),
  material: { [Material.Card]: new SpreadCards(), [Material.Token]: new Token() },
  locators: { [Place.Army]: army, [Place.Discard]: discard, [Place.OnCard]: onCard }
})

const place = (type: number, index: number, item?) => {
  const context = contextOf(type, index)
  return context.material[type].getItemTransform(item ?? context.rules.material(type).getItem(index), context).join(' ')
}

describe('MaterialDescription.getLocator', () => {
  it('is the locator of the location by default', () => {
    const context = contextOf(Material.Card, 0)
    expect(getItemLocator(context.rules.material(Material.Card).getItem(0), context)).toBe(army)
    expect(place(Material.Card, 0)).toContain('translate3d(-10em, 0em, 0em)')
  })

  it('displays an item somewhere else without moving it in the game', () => {
    expect(place(Material.Card, 1)).toContain('translate3d(0em, 30em, 0em)')
    expect(contextOf(Material.Card, 1).rules.material(Material.Card).getItem(1).location).toEqual({ type: Place.Army })
  })

  it('takes along what lies on the item, and only that', () => {
    expect(place(Material.Token, 0)).toContain('translate3d(-10em, 0em, 0em)')
    expect(place(Material.Token, 1)).toContain('translate3d(0em, 30em, 0em)')
  })

  it('tells that what lies on the item has a new place', () => {
    const deps = [0, 1].map((index) => {
      const context = contextOf(Material.Token, index)
      return onCard.getFullPositionDependencies(context.rules.material(Material.Token).getItem(index).location, context)
    })
    expect(deps[0]).not.toEqual(deps[1])
  })

  it('leaves out where the parent is displayed when the item is rendered inside it', () => {
    const context = { ...contextOf(Material.Card, 1), relativeToParent: true }
    expect(getItemLocator(context.rules.material(Material.Card).getItem(1), context)).toBe(army)
  })

  it('is where the item leaves from, and the locator of the new location where it goes', () => {
    const context = contextOf(Material.Card, 1)
    const move = context.rules.material(Material.Card).index(1).moveItem({ type: Place.Discard })
    const css = new MoveItemAnimations().getItemAnimation(context, { move, duration: 1 }, { xMin: 0, xMax: 100, yMin: 0, yMax: 100 })
    const styles = JSON.stringify(css)
    expect(styles).toContain('translate3d(0em, 30em')
    expect(styles).toContain('translate3d(50em, 0em')
    expect(styles).not.toContain('translate3d(-10em')
  })
})
