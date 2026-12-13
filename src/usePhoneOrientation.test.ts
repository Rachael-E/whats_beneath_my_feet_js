// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePhoneOrientation } from './usePhoneOrientation'

function Harness() {
  const { status, message, reading, start, stop } = usePhoneOrientation()
  return createElement('div', null,
    createElement('button', { id: 'start', onClick: () => void start() }, 'Start'),
    createElement('button', { id: 'stop', onClick: stop }, 'Stop'),
    createElement('output', null, `${status}|${message}|${reading?.alpha ?? 'no reading'}`),
  )
}

describe('phone orientation lifecycle', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('DeviceOrientationEvent', class {})
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    act(() => root.render(createElement(Harness)))
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function click(id: string) {
    const button = container.querySelector<HTMLButtonElement>(id)
    if (!button) throw new Error(`Missing button ${id}`)
    button.click()
  }

  function sendReading() {
    const event = Object.assign(new Event('deviceorientation'), { alpha: 30, beta: 0, gamma: 0, absolute: false })
    window.dispatchEvent(event)
  }

  function hidePage() {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  }

  it('removes listeners and clears readings when stopped', async () => {
    await act(async () => click('#start'))
    act(sendReading)
    expect(container.textContent).toContain('ready||30')

    act(() => click('#stop'))
    act(sendReading)
    expect(container.textContent).toContain('idle||no reading')
  })

  it('stops and clears readings when the page is hidden, then allows a retry', async () => {
    await act(async () => click('#start'))
    act(sendReading)
    act(hidePage)
    act(sendReading)
    expect(container.textContent).toContain('Phone guidance stopped while this page was hidden')
    expect(container.textContent).toContain('no reading')

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    await act(async () => click('#start'))
    act(sendReading)
    expect(container.textContent).toContain('ready||30')
  })

  it('does not attach sensors if a pending permission request finishes after the page is hidden', async () => {
    let grant: (permission: PermissionState) => void = () => { throw new Error('Permission not requested') }
    const permission = new Promise<PermissionState>((resolve) => { grant = resolve })
    vi.stubGlobal('DeviceOrientationEvent', class {
      static requestPermission() { return permission }
    })
    const addListener = vi.spyOn(window, 'addEventListener')

    await act(async () => click('#start'))
    act(hidePage)
    await act(async () => grant('granted'))

    expect(addListener.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(false)
    expect(container.textContent).toContain('Phone guidance stopped while this page was hidden')
  })
})
