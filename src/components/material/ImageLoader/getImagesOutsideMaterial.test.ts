import { afterEach, describe, expect, it } from 'vitest'
import { importedImagesKey } from '../../../importedImages'
import { preloadImages } from '../../../vite'
import { translateMaterial } from '../../GameProvider/translateMaterial'
import { getImagesOutsideMaterial } from './getImagesOutsideMaterial'

const importImages = (...images: string[]) => (globalThis as any)[importedImagesKey] = new Set(images)

/** Like the descriptions of the games: an expansion that is not played is held, but not asked for */
class Card {
  image?: string
  images?: Record<number, string | string[]>
  constructor(images: Record<number, string | string[]>) {
    this.images = images
  }
  getImages() {
    return []
  }
}

describe('getImagesOutsideMaterial', () => {
  afterEach(() => {
    delete (globalThis as any)[importedImagesKey]
  })

  it('gives nothing without the plugin', () => {
    expect(getImagesOutsideMaterial({ material: { 1: new Card({ 1: 'a.jpg' }) } as any })).toEqual([])
  })

  it('leaves out what the descriptions hold, even when they do not ask for it', () => {
    importImages('panel.jpg', 'card.jpg', 'alternative.jpg', 'location.jpg', 'portrait.jpg', 'data:image/png;base64,AA')
    expect(getImagesOutsideMaterial({
      material: { 1: new Card({ 1: 'card.jpg', 2: ['alternative.jpg'] }) } as any,
      locators: { 1: { locationDescription: { image: 'location.jpg' } } } as any,
      portrait: { material: { 1: new Card({ 1: 'portrait.jpg' }) } as any }
    })).toEqual(['panel.jpg'])
  })

  it('leaves out every language, even when the first render starts again once the material is translated', () => {
    importImages('panel.jpg', 'en.jpg', 'fr.jpg', 'de.jpg')
    const game = { material: { 1: new Card({ 1: 'en.jpg' }) }, materialI18n: { fr: { 1: new Card({ 1: 'fr.jpg' }) }, de: { 1: new Card({ 1: 'de.jpg' }) } } } as any
    expect(getImagesOutsideMaterial(game)).toEqual(['panel.jpg'])
    translateMaterial(game.material, game.materialI18n.fr)
    expect(getImagesOutsideMaterial({ ...game })).toEqual(['panel.jpg'])
  })

  it('goes through descriptions that refer to each other', () => {
    importImages('panel.jpg', 'card.jpg')
    const card: any = new Card({ 1: 'card.jpg' })
    card.itself = { card }
    expect(getImagesOutsideMaterial({ material: { 1: card } as any })).toEqual(['panel.jpg'])
  })
})

describe('preloadImages', () => {
  const transform = (code: string, id: string) => (preloadImages().transform as any)(code, id)

  it('makes an imported image tell its address', () => {
    const { code, moduleSideEffects } = transform('export default "/src/images/a.png"', '/src/images/a.png?format=webp')
    expect(code).toContain('const image = "/src/images/a.png";')
    expect(code).toContain('export default image')
    expect(moduleSideEffects).toBe(true)
  })

  it('leaves everything else as it is', () => {
    expect(transform('export default 1', '/src/a.ts')).toBeUndefined()
    expect(transform('export default "<svg/>"', '/src/a.svg?raw')).toBeUndefined()
    expect(transform('export default "/a.png"', '/node_modules/x/a.png')).toBeUndefined()
  })
})
