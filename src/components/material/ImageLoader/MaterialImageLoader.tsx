import { uniq } from 'es-toolkit'
import { FC, useContext, useMemo } from 'react'
import { gameContext } from '../../GameProvider'
import { ImagesLoader, ImagesLoaderProps } from '../../ImagesLoader'

type MaterialImageLoaderProps = Omit<ImagesLoaderProps, 'images'>;

const MaterialImageLoader: FC<MaterialImageLoaderProps> = (props) => {
  const context = useContext(gameContext)
  const images = useMemo(() => {
    const images: string[] = []
    // The images of both layouts: nothing is missing when the player turns their phone
    for (const { material, locators } of [context.landscape ?? context, context.portrait ?? {}]) {
      for (const description of Object.values(material ?? {})) {
        if (description) images.push(...description.getImages())
      }
      for (const locator of Object.values(locators ?? {})) {
        if (locator?.locationDescription) images.push(...locator.locationDescription.getImages())
      }
    }
    return context.portrait ? uniq(images) : images
    // The same images whichever layout is displayed
  }, [context.landscape?.material ?? context.material, context.landscape?.locators ?? context.locators])

  return <ImagesLoader images={images} {...props} />
}

export {
  MaterialImageLoader
}
