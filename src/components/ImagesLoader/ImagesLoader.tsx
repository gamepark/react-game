import { useEffect, useRef, useState } from 'react'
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
  images: string[]
  onImagesLoad?: () => void
  /** Called each time an image is loaded or could not be: give it to the {@link LoadingScreen} to display a progress bar */
  onProgress?: (progress: ImagesProgress) => void
}

export const ImagesLoader = ({ images, onImagesLoad, onProgress }: ImagesLoaderProps) => {
  const loaded = useRef(new Set<number>())
  const failed = useRef(new Set<number>())
  // An image that failed is mounted again with a new key: the browser asks for it again
  const [attempts, setAttempts] = useState<Record<number, number>>({})

  const retry = () => {
    const indexes = [...failed.current]
    failed.current.clear()
    setAttempts((attempts) => ({ ...attempts, ...Object.fromEntries(indexes.map((index) => [index, (attempts[index] ?? 0) + 1])) }))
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
  const onLoad = (index: number) => {
    if (loaded.current.has(index)) return
    loaded.current.add(index)
    report()
    if (loaded.current.size === images.length) onImagesLoad?.()
  }
  const onError = (index: number) => {
    failed.current.add(index)
    report()
  }

  const isEmpty = images.length === 0
  useEffect(() => {
    if (!isEmpty || !onImagesLoad) return
    const timeout = setTimeout(onImagesLoad)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmpty])

  return (
    <>
      {images.map((image, index) => (
        <Picture key={`${index}-${attempts[index] ?? 0}`} src={image} alt="" style={{ display: 'none' }} onLoad={() => onLoad(index)} onError={() => onError(index)}/>
      ))}
    </>
  )
}
