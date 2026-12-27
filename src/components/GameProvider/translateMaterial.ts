import { isEqual, isPlainObject, merge } from 'es-toolkit'

type Properties = Record<PropertyKey, any>

/**
 * Puts the translated descriptions in the material, for the landscape and the portrait layouts.
 * A translated description takes the place of the landscape one. A portrait description stays, as it has its own size: it only takes the
 * translation of what it does not redefine.
 * Called at every render, so doing it again must change nothing.
 */
export const translateMaterial = (material?: Properties, i18n?: Properties, portrait?: Properties, portraitI18n?: Properties) => {
  if (portrait && i18n) {
    // Before the landscape is translated: the portrait is compared with what the game wrote
    for (const type of Object.keys(i18n)) {
      if (portrait[type] && i18n[type] && !portraitI18n?.[type]) {
        Object.assign(portrait[type], pickNotRedefined(i18n[type], portrait[type], material?.[type]))
      }
    }
  }
  if (material && i18n) merge(material, i18n)
  if (portrait && portraitI18n) merge(portrait, portraitI18n)
}

const pickNotRedefined = (translated: Properties, portrait: Properties, landscape?: Properties): Properties => {
  const result: Properties = {}
  for (const [key, value] of Object.entries(translated)) {
    if (value === undefined) continue
    if (portrait[key] === undefined || isEqual(portrait[key], landscape?.[key])) {
      result[key] = value
    } else if (isPlainObject(value) && isPlainObject(portrait[key])) {
      // A new object: the game may share the same one between its descriptions
      result[key] = { ...portrait[key], ...pickNotRedefined(value, portrait[key], landscape?.[key]) }
    }
  }
  return result
}
