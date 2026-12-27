// @vitest-environment jsdom
import { act, createElement, useSyncExternalStore } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useIsAnimating } from './useIsAnimating'

describe('useIsAnimating', () => {
  let frames: Map<number, () => void>
  let isAnimated: boolean
  let notify: () => void
  let animating: boolean
  let root: Root

  /** The animations are in a store, like in the games: React updates the page synchronously when it changes */
  const Item = () => {
    animating = useIsAnimating(
      useSyncExternalStore(
        (listener) => {
          notify = listener
          return () => {}
        },
        () => isAnimated
      )
    )
    return null
  }

  const render = (animated: boolean) => {
    isAnimated = animated
    act(() => root.render(createElement(Item)))
  }

  const setAnimated = (animated: boolean) => {
    isAnimated = animated
    act(() => notify())
  }

  const nextFrame = () => {
    const callbacks = [...frames.values()]
    frames.clear()
    act(() => callbacks.forEach((callback) => callback()))
  }

  beforeEach(() => {
    let id = 0
    frames = new Map()
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
      frames.set(++id, callback)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    root = createRoot(document.createElement('div'))
  })

  afterEach(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })

  it('is true as soon as an animation starts', () => {
    render(false)
    expect(animating).toBe(false)
    setAnimated(true)
    expect(animating).toBe(true)
  })

  it('stays true after the animation until a frame was painted', () => {
    render(true)
    setAnimated(false)
    expect(animating).toBe(true)
    nextFrame()
    expect(animating).toBe(true)
    nextFrame()
    expect(animating).toBe(false)
  })

  it('stays true when another animation starts in the meantime', () => {
    render(true)
    setAnimated(false)
    nextFrame()
    setAnimated(true)
    nextFrame()
    nextFrame()
    expect(animating).toBe(true)
  })
})
