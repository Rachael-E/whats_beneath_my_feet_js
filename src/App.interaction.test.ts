// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./Globe', () => ({ default: () => null }))

it('opens the information dialog and closes it with Escape', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  try {
    act(() => root.render(createElement(App)))
    const dialog = container.querySelector('dialog')
    const openButton = container.querySelector<HTMLButtonElement>('[aria-label="Open information"]')
    if (!dialog || !openButton) throw new Error('Information dialog is missing')
    dialog.showModal = () => { dialog.open = true }
    dialog.close = () => { dialog.open = false }

    act(() => openButton.click())
    expect(dialog.open).toBe(true)
    act(() => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(dialog.open).toBe(false)
  } finally {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})
