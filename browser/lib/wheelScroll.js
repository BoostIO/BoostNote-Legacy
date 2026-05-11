const CHROME_MOUSEWHEEL_PIXEL_RATIO = -0.7
const FIREFOX_DOM_MOUSE_SCROLL_LINE_HEIGHT = 15
const DEFAULT_WHEEL_LINE_HEIGHT = 40

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

export function normalizeWheelPixels(event, scroller) {
  if (event.deltaX != null || event.deltaY != null) {
    let x = event.deltaX || 0
    let y = event.deltaY || 0

    if (event.deltaMode === 1) {
      x *= DEFAULT_WHEEL_LINE_HEIGHT
      y *= DEFAULT_WHEEL_LINE_HEIGHT
    } else if (event.deltaMode === 2 && scroller != null) {
      x *= scroller.clientWidth
      y *= scroller.clientHeight
    }

    return { x, y }
  }

  let x = event.wheelDeltaX || 0
  let y = event.wheelDeltaY != null ? event.wheelDeltaY : event.wheelDelta || 0

  if (event.detail != null && event.wheelDelta == null) {
    if (event.axis === event.HORIZONTAL_AXIS) {
      x = event.detail * FIREFOX_DOM_MOUSE_SCROLL_LINE_HEIGHT
      y = 0
    } else {
      x = 0
      y = event.detail * FIREFOX_DOM_MOUSE_SCROLL_LINE_HEIGHT
    }

    return { x, y }
  }

  return {
    x: x * CHROME_MOUSEWHEEL_PIXEL_RATIO,
    y: y * CHROME_MOUSEWHEEL_PIXEL_RATIO
  }
}

export function getWheelScrollTop(event, scroller) {
  const delta = normalizeWheelPixels(event, scroller)
  if (!Number.isFinite(delta.y) || delta.y === 0) return null

  const maxScrollTop = Math.max(
    0,
    scroller.scrollHeight - scroller.clientHeight
  )
  if (maxScrollTop === 0) return null

  const nextScrollTop = clamp(scroller.scrollTop + delta.y, 0, maxScrollTop)
  return nextScrollTop === scroller.scrollTop ? null : nextScrollTop
}
