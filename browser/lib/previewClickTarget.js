const INTERACTIVE_PREVIEW_SELECTOR = [
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'summary',
  'details',
  'audio',
  'video',
  'iframe',
  'object',
  'embed',
  'canvas',
  'svg',
  'img',
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="link"]'
].join(',')

export default function isPreviewToggleTarget(element, lineNumber) {
  if (element == null || element.tagName == null) return false
  if (element.tagName === 'BODY') return true
  if (lineNumber === -1) return false

  if (typeof element.closest !== 'function') return true

  return element.closest(INTERACTIVE_PREVIEW_SELECTOR) == null
}
