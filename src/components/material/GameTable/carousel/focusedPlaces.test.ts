import { Location, Material, MaterialItem } from '@gamepark/rules-api'
import { describe, expect, it, vi } from 'vitest'
import type { MaterialContext } from '../../../../locators'
import type { MaterialFocus } from '../focus'

// The locators import the components, that need a browser
vi.mock('../../../../components', () => ({ DropAreaDescription: class {}, LocationDescription: class {} }))
const { CarouselLocator, Locator } = await import('../../../../locators')
const { getFocusedPlaces } = await import('./focusedPlaces')

enum Type { Card = 1, Token }
enum Place { Row = 1, OnCard, Elsewhere, Numbers }

const items: Record<number, MaterialItem[]> = {
  [Type.Card]: [...[0, 1, 2, 3, 4].map((x) => ({ location: { type: Place.Row, x } })), { location: { type: Place.Elsewhere } }],
  [Type.Token]: [{ location: { type: Place.OnCard, parent: 3 } }]
}
const material = (type: number) => new Material(type, items[type])
const locator = new CarouselLocator({ gap: { x: 8 }, coordinates: { x: -20, y: 0 }, maxCount: 2 })
locator.countItems = () => 5
const onCard = () => Object.assign(new Locator(), { parentItemType: Type.Card })
const context = {
  rules: { material },
  material: {},
  locators: { [Place.Row]: locator, [Place.OnCard]: onCard(), [Place.Elsewhere]: new Locator(), [Place.Numbers]: onCard() }
} as unknown as MaterialContext

const getPlaces = (focus: { materials?: Material[], locations?: Location[] }) => {
  const location = { type: Place.Row }
  const carousel = locator.getCarousel(location, context)!
  return getFocusedPlaces({ materials: [], staticItems: [], locations: [], ...focus } as MaterialFocus, { location, locator, carousel }, context)
}

describe('focused places', () => {
  it('has the items of the row', () => expect(getPlaces({ materials: [material(Type.Card).index([1, 4, 5])] })).toEqual([1, 4]))

  it('has the item that carries what is in focus', () => {
    expect(getPlaces({ materials: [material(Type.Token)] })).toEqual([3])
    expect(getPlaces({ locations: [{ type: Place.Numbers, parent: 2 }] })).toEqual([2])
  })

  it('counts an item once', () => expect(getPlaces({ materials: [material(Type.Token), material(Type.Card).index(3)] })).toEqual([3]))

  it('has nothing when the whole row is in focus', () => expect(getPlaces({ materials: [material(Type.Card)] })).toEqual([]))
})
