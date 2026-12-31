// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocationComponent } from './LocationComponent'

vi.mock('../../../hooks', () => ({ useMaterialContext: () => ({}), usePlay: () => () => {} }))
vi.mock('./LocationDisplay', () => ({
  LocationDisplay: ({ location: _location, description: _description, ...props }: Record<string, unknown>) => createElement('div', props)
}))

describe('LocationComponent', () => {
  let container: HTMLElement
  let root: Root

  const render = (props: { onShortClick?: () => void; onLongClick?: () => void }) =>
    act(() =>
      root.render(createElement(LocationComponent, { location: { type: 1 }, description: { displayHelp: () => undefined }, ...props } as never))
    )

  const element = () => container.firstElementChild!
  const fire = (type: string) => act(() => element().dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 })))
  const isClickingAnimated = () => getComputedStyle(element()).animation.includes('animation-')

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('PointerEvent', MouseEvent)
    container = document.body.appendChild(document.createElement('div'))
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  it('is animated while it is pressed, when a long click does something', () => {
    render({ onLongClick: () => {} })
    fire('pointerdown')
    expect(isClickingAnimated()).toBe(true)
    fire('pointerup')
    expect(isClickingAnimated()).toBe(false)
  })

  it('is not animated later, when a long click does something again after a short click', () => {
    render({ onShortClick: () => {} })
    fire('pointerdown')
    fire('pointerup')
    render({ onLongClick: () => {} })
    expect(isClickingAnimated()).toBe(false)
  })
})
