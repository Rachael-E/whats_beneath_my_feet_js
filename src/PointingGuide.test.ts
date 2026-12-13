import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PointingGuide from './PointingGuide'
import DirectionSummary from './DirectionSummary'

describe('pointing view', () => {
  it('switches the map entry button for a return control in pointing mode', () => {
    const direction = { bearing: 90, depression: 45, distance: 1 }
    const onViewChange = () => {}
    const map = renderToStaticMarkup(createElement(PointingGuide, { direction, isAiming: false, onViewChange }))
    const aiming = renderToStaticMarkup(createElement(PointingGuide, { direction, isAiming: true, onViewChange }))

    expect(map).toContain('Point toward destination')
    expect(map).not.toContain('Back to map')
    expect(aiming).toContain('Back to map')
    expect(aiming).not.toContain('Point toward destination')
  })

  it('labels the calculated direction with the selected starting location', () => {
    const direction = { bearing: 90, depression: 45, distance: 1 }
    const selected = renderToStaticMarkup(createElement(DirectionSummary, { direction, startingLocation: 'Linlithgow, Scotland' }))
    const empty = renderToStaticMarkup(createElement(DirectionSummary, { direction: null }))

    expect(selected).toContain('Orientation relative to Linlithgow, Scotland')
    expect(empty).toContain('Orientation relative to starting location')
  })
})
