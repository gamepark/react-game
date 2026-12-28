// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImagesLoader, ImagesProgress } from './ImagesLoader'

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))

describe('ImagesLoader', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('gives a progress that never goes back when the game adds images on the way', async () => {
    const container = document.createElement('div')
    const root = createRoot(container)
    const reports: ImagesProgress[] = []
    const onProgress = (progress: ImagesProgress) => reports.push(progress)
    const onImagesLoad = vi.fn()
    const load = async (count: number) => {
      const images = [...container.querySelectorAll('img')].filter((image) => !image.dataset.loaded).slice(0, count)
      act(() => images.forEach((image) => {
        image.dataset.loaded = 'true'
        image.dispatchEvent(new Event('load'))
      }))
      await wait(40)
    }
    const base = ['a', 'b', 'c', 'd']
    act(() => root.render(createElement(ImagesLoader, { images: base, onProgress })))
    await load(4)
    expect(onImagesLoad).not.toHaveBeenCalled()
    act(() => root.render(createElement(ImagesLoader, { images: [...base, 'e', 'f', 'g', 'h'], onProgress, onImagesLoad })))
    await wait(40)
    await load(2)
    await load(2)
    const ratios = reports.map(({ ratio }) => ratio)
    expect(ratios).toEqual([...ratios].sort((a, b) => a - b))
    expect(ratios.at(-1)).toBe(1)
    // What was displayed before: it goes back
    const parts = reports.map(({ loaded, total }) => loaded / total)
    expect(parts).not.toEqual([...parts].sort((a, b) => a - b))
    expect(onImagesLoad).toHaveBeenCalledOnce()
    act(() => root.unmount())
  })
})
