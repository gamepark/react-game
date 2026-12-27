import { FC, useCallback, useEffect, useRef, useState } from 'react'
import { ImagesProgress } from '../../ImagesLoader'
import { LoadingScreen, LoadingScreenProps } from '../../LoadingScreen'
import { MaterialImageLoader } from './MaterialImageLoader'

export type MaterialLoadingScreenProps = Omit<LoadingScreenProps, 'progress'> & {
  /** Called once, when all the images of the material are loaded */
  onImagesLoad?: () => void
}

/**
 * The {@link LoadingScreen} and the {@link MaterialImageLoader} together: loads the images of the game, and displays their progress.
 * The progress stays in here, so the game behind is not rendered each time an image is loaded.
 * Do not use it with another {@link MaterialImageLoader}: the images would be mounted twice.
 */
export const MaterialLoadingScreen: FC<MaterialLoadingScreenProps> = ({ onImagesLoad, ...props }) => {
  const [progress, setProgress] = useState<ImagesProgress>()
  // The game can give a new function each time it renders: the images must not be rendered again for that
  const callback = useRef(onImagesLoad)
  useEffect(() => {
    callback.current = onImagesLoad
  })
  const onLoad = useCallback(() => callback.current?.(), [])
  return (
    <>
      <LoadingScreen {...props} progress={progress}/>
      <MaterialImageLoader onImagesLoad={onLoad} onProgress={setProgress}/>
    </>
  )
}
