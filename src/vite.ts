import type { Plugin } from 'vite'
import { importedImagesKey } from './importedImages.js'

const imageFile = /\.(png|jpe?g|webp|avif|gif|svg)$/i
/** Imported as something else than the address of an image */
const otherImport = /[?&](raw|react|component)\b/

/**
 * For the vite.config of a game: every image that its code imports is preloaded with the game, without having to list any.
 * The images of the material and of the locations are left to their descriptions: see {@link ComponentDescription.getImages}.
 *
 * Each imported image tells its own address when the game starts. What comes out is then the same in development and once built,
 * and an image that nothing imports is never loaded.
 */
export function preloadImages(): Plugin {
  return {
    name: 'gamepark-preload-images',
    enforce: 'post',
    transform(code, id) {
      const [file] = id.split('?')
      if (!imageFile.test(file) || otherImport.test(id) || file.includes('/node_modules/')) return
      const exported = /^\s*export default\s+([\s\S]+?);?\s*$/.exec(code)
      if (!exported) return
      return {
        code: `const image = ${exported[1]};\n(globalThis.${importedImagesKey} ??= new Set()).add(image);\nexport default image;`,
        map: null,
        // Otherwise the line above could be dropped from the build
        moduleSideEffects: true
      }
    }
  }
}
