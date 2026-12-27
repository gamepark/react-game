import { useEffect, useMemo, useRef, useState } from 'react'
import { Picture } from '../Picture'
import { getNextRatio } from './getNextRatio'

export type ImagesProgress = {
  /** How many images are loaded */
  loaded: number
  /** How many images there are to load */
  total: number
  /** From 0 to 1, what to display: it never goes back, even when images are added on the way */
  ratio: number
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
  const ratio = useRef({ value: 0, loaded: 0 })
  // The images can change between the moment the progress is asked for and the frame that gives it
  const latest = useRef({ total: 0, isComplete: false })
  useEffect(() => {
    latest.current = { total: images.length, isComplete: onImagesLoad !== undefined }
  })
  const report = () => {
    if (!onProgress || frame.current !== undefined) return
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined
      const { total, isComplete } = latest.current
      const { size } = loaded.current
      // As long as there may be more images to come, there is always something left
      const left = total - size + (isComplete ? 0 : 1)
      ratio.current = { value: getNextRatio(ratio.current.value, size - ratio.current.loaded, left), loaded: size }
      onProgress({ loaded: size, total, ratio: ratio.current.value, failed: failed.current.size, retry })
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
    const timeout = setTimeout(() => {
      report()
      checkDone()
    })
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
