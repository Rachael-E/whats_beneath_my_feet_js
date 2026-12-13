import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('location selection', () => {
  it('keeps the distance without a submit button or coordinate readouts', () => {
    const html = renderToStaticMarkup(createElement(App))
    expect(html).toContain('Straight-line distance through Earth')
    expect(html).not.toContain('Show locations')
    expect(html).not.toContain('Starting coordinates')
    expect(html).not.toContain('Other coordinates')
    expect(html).toContain('Readings are approximate!')
  })

  it('does not display a privacy section', () => {
    const html = renderToStaticMarkup(createElement(App))
    expect(html).not.toContain('Privacy')
    expect(html).not.toContain('GitHub privacy statement')
  })
})
