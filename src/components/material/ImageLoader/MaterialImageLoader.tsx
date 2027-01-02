import { useGameSelector } from '@gamepark/react-client'
import { MaterialGame } from '@gamepark/rules-api'
import { FC, memo, useContext, useMemo } from 'react'
import { gameContext } from '../../GameProvider'
import { ImagesLoader, ImagesLoaderProps } from '../../ImagesLoader'

type MaterialImageLoaderProps = Omit<ImagesLoaderProps, 'images'>;

/**
 * Loads the images of the material and of the locations, for this game: see {@link ComponentDescription.getImages}.
 * With the Vite plugin preloadImages, the other images that the game imports are loaded too.
 * The loading starts before the game is known. Once it is, the images that only this game needs are added, and onImagesLoad waits for them.
 * Memoized: with stable callbacks, the progress it reports does not render all the images again
 */
const MaterialImageLoader: FC<MaterialImageLoaderProps> = memo(function MaterialImageLoader({ onImagesLoad, ...props }) {
  const context = useContext(gameContext)
  // The first state is kept: the images do not depend on the moves, and must not be rendered at each of them
  const game = useGameSelector((state) => state.state as MaterialGame | undefined, (previous) => previous !== undefined)
  const images = useMemo(() => {
    const images: string[] = [...context.imagesOutsideMaterial ?? []]
    // The images of both layouts: nothing is missing when the player turns their phone. An image given twice is only loaded once
    for (const { material, locators } of [context.landscape ?? context, context.portrait ?? {}]) {
      for (const description of Object.values(material ?? {})) {
        if (description) images.push(...description.getImages(game))
      }
      for (const locator of Object.values(locators ?? {})) {
        if (locator?.locationDescription) images.push(...locator.locationDescription.getImages(game))
      }
    }
    return images
    // The same images whichever layout is displayed
  }, [context.landscape?.material ?? context.material, context.landscape?.locators ?? context.locators, context.imagesOutsideMaterial, game])

  return <ImagesLoader images={images} onImagesLoad={game && onImagesLoad} {...props} />
})

export {
  MaterialImageLoader
}
