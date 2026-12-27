import { useEffect, useMemo, useRef, useState } from 'react'
import { Picture } from '../Picture'

export type ImagesProgress = {
  /** How many images are loaded */
  loaded: number
  /** How many images there are to load */
  total: number
  /** How many images could not be loaded. They are not asked again until {@link retry} is called */
  failed: number
  /** Loads again the images that failed, and only them */
  retry: () => void
}

export type ImagesLoaderProps = {
  /** Images can be added while the first ones are loading: they are not loaded again */
  images: string[]
  /** Called once, when all the images are loaded. As long as it is not given, there may be more images to come */
  onImagesLoad?: () => void
  /** Called each time an image is loaded or could not be: give it to the {@link LoadingScreen} to display a progress bar */
  onProgress?: (progress: ImagesProgress) => void
}

export const ImagesLoader = ({ images: allImages, onImagesLoad, onProgress }: ImagesLoaderProps) => {
  const images = useMemo(() => [...new Set(allImages)], [allImages])
  const loaded = useRef(new Set<string>())
  const failed = useRef(new Set<string>())
  const isDone = useRef(false)
  // An image that failed is mounted again with a new key: the browser asks for it again
  const [attempts, setAttempts] = useState<Record<string, number>>({})

  const retry = () => {
    const retried = [...failed.current]
    failed.current.clear()
    setAttempts((attempts) => ({ ...attempts, ...Object.fromEntries(retried.map((image) => [image, (attempts[image] ?? 0) + 1])) }))
    report()
  }
  // Many images can arrive together: the progress is given once per frame at most
  const frame = useRef<number>(undefined)
  const report = () => {
    if (!onProgress || frame.current !== undefined) return
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined
      onProgress({ loaded: loaded.current.size, total: images.length, failed: failed.current.size, retry })
    })
  }
  useEffect(() => () => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    frame.current = undefined
  }, [])
  const checkDone = () => {
    if (isDone.current || !onImagesLoad || images.some((image) => !loaded.current.has(image))) return
    isDone.current = true
    onImagesLoad()
  }
  const onLoad = (image: string) => {
    if (loaded.current.has(image)) return
    loaded.current.add(image)
    report()
    checkDone()
  }
  const onError = (image: string) => {
    failed.current.add(image)
    report()
  }

  // Nothing is left to load when the last images are known: no image will tell it
  const isWaited = onImagesLoad !== undefined
  useEffect(() => {
    if (!isWaited) return
    const timeout = setTimeout(checkDone)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, isWaited])

  return (
    <>
      {images.map((image) => (
        <Picture key={`${image}-${attempts[image] ?? 0}`} src={image} alt="" style={{ display: 'none' }} onLoad={() => onLoad(image)} onError={() => onError(image)}/>
      ))}
    </>
  )
}
