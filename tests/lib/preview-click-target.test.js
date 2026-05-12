import isPreviewToggleTarget from 'browser/lib/previewClickTarget'

function createElement(html, selector) {
  const wrapper = document.createElement('div')
  wrapper.innerHTML = html
  document.body.appendChild(wrapper)
  return wrapper.querySelector(selector)
}

afterEach(() => {
  document.body.innerHTML = ''
})

test('allows body clicks to preserve existing preview toggle behavior', () => {
  expect(isPreviewToggleTarget(document.body, -1)).toBe(true)
})

test('allows rendered markdown text with a source line to toggle preview', () => {
  const text = createElement('<p data-line="2"><span>text</span></p>', 'span')

  expect(isPreviewToggleTarget(text, 2)).toBe(true)
})

test('ignores rendered content without a source line', () => {
  const text = createElement('<p><span>text</span></p>', 'span')

  expect(isPreviewToggleTarget(text, -1)).toBe(false)
})

test('keeps interactive preview elements from toggling edit mode', () => {
  const targets = [
    createElement('<a data-line="1" href="https://example.com">link</a>', 'a'),
    createElement(
      '<details data-line="1"><summary>title</summary></details>',
      'summary'
    ),
    createElement('<p data-line="1"><img src="image.png"></p>', 'img')
  ]

  targets.forEach(target => {
    expect(isPreviewToggleTarget(target, 1)).toBe(false)
  })
})
