import { getImportedImages } from '../../../importedImages'
import { GameContext } from '../../GameProvider'

/**
 * The images that the game imports and that no description holds: panels, buttons, helps, scores...
 *
 * The descriptions already say what to load for this game and this language. So an image they hold is left out even when they do not ask for it:
 * it belongs to an expansion that is not played, or to another language.
 * Must first be called before the material is translated, as the translation replaces the images of the original language.
 * The result is then kept with the material, not in the state of a component: React starts the first render again when something suspends,
 * and the material is already translated by then.
 */
export const getImagesOutsideMaterial = (context: Partial<GameContext>): string[] => {
  const { material } = context
  if (!material) return findImagesOutsideMaterial(context)
  let images = known.get(material)
  if (!images) {
    images = findImagesOutsideMaterial(context)
    known.set(material, images)
  }
  return images
}

const known = new WeakMap<object, string[]>()

const findImagesOutsideMaterial = ({ material, locators, materialI18n, portrait }: Partial<GameContext>): string[] => {
  const imported = new Set(getImportedImages())
  if (!imported.size) return []
  const visited = new Set<object>()
  const leaveOut = (value: unknown) => {
    if (typeof value === 'string') {
      imported.delete(value)
    } else if (typeof value === 'object' && value !== null && !visited.has(value)) {
      visited.add(value)
      Object.values(value).forEach(leaveOut)
    }
  }
  leaveOut([material, locators, materialI18n, portrait])
  return [...imported]
}
