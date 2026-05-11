import {
  getWheelScrollTop,
  normalizeWheelPixels
} from '../../browser/lib/wheelScroll'

function createScroller(props = {}) {
  return {
    clientHeight: 300,
    clientWidth: 500,
    scrollHeight: 1000,
    scrollTop: 100,
    ...props
  }
}

test('normalizes chrome mousewheel deltas to scroll pixels', () => {
  expect(normalizeWheelPixels({ wheelDeltaY: -120 }).y).toBe(84)
  expect(normalizeWheelPixels({ wheelDeltaY: 120 }).y).toBe(-84)
})

test('normalizes standard wheel line deltas to scroll pixels', () => {
  expect(normalizeWheelPixels({ deltaY: 3, deltaMode: 1 }).y).toBe(120)
})

test('returns the fallback scroll top for vertical wheel movement', () => {
  expect(getWheelScrollTop({ wheelDeltaY: -120 }, createScroller())).toBe(184)
})

test('clamps the fallback scroll top to the scroll range', () => {
  const scroller = createScroller({ scrollTop: 680 })

  expect(getWheelScrollTop({ wheelDeltaY: -120 }, scroller)).toBe(700)
})

test('does not return a fallback when the editor cannot scroll vertically', () => {
  const scroller = createScroller({ clientHeight: 300, scrollHeight: 300 })

  expect(getWheelScrollTop({ wheelDeltaY: -120 }, scroller)).toBe(null)
})
