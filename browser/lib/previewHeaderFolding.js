const HEADING_SELECTOR = 'h1,h2,h3,h4,h5,h6'
const FOLDED_HEADING_SELECTOR = HEADING_SELECTOR.split(',')
  .map(heading => `${heading}[data-preview-folded="true"]`)
  .join(',')
const FOLD_TOGGLE_CLASS = 'previewFoldToggle'
const FOLDED_ATTR = 'data-preview-folded'
const HIDDEN_ATTR = 'data-preview-fold-hidden'

function getHeadingLevel(element) {
  if (element == null || element.tagName == null) return null

  const match = element.tagName.match(/^H([1-6])$/)
  return match == null ? null : parseInt(match[1], 10)
}

export function getHeaderFoldRange(header) {
  const headerLevel = getHeadingLevel(header)
  const elements = []

  if (headerLevel == null) return elements

  let element = header.nextElementSibling
  while (element != null) {
    const nextHeaderLevel = getHeadingLevel(element)
    if (nextHeaderLevel != null && nextHeaderLevel <= headerLevel) break

    elements.push(element)
    element = element.nextElementSibling
  }

  return elements
}

function setToggleState(header, folded) {
  const toggle = header.querySelector(`.${FOLD_TOGGLE_CLASS}`)
  if (toggle == null) return

  toggle.textContent = folded ? '+' : '-'
  toggle.setAttribute('aria-expanded', folded ? 'false' : 'true')
}

function clearFoldedElements(doc) {
  const hiddenElements = doc.querySelectorAll(`[${HIDDEN_ATTR}="true"]`)

  Array.prototype.forEach.call(hiddenElements, element => {
    element.style.display = ''
    element.removeAttribute(HIDDEN_ATTR)
  })
}

export function applyHeaderFolds(doc) {
  clearFoldedElements(doc)

  const foldedHeaders = doc.querySelectorAll(FOLDED_HEADING_SELECTOR)

  Array.prototype.forEach.call(foldedHeaders, header => {
    getHeaderFoldRange(header).forEach(element => {
      element.style.display = 'none'
      element.setAttribute(HIDDEN_ATTR, 'true')
    })
  })
}

export function setHeaderFolded(header, folded) {
  header.setAttribute(FOLDED_ATTR, folded ? 'true' : 'false')
  setToggleState(header, folded)
  applyHeaderFolds(header.ownerDocument)
}

function createToggle(doc, header) {
  const toggle = doc.createElement('button')
  toggle.type = 'button'
  toggle.className = FOLD_TOGGLE_CLASS
  toggle.textContent = '-'
  toggle.setAttribute('aria-label', 'Toggle section')
  toggle.setAttribute('aria-expanded', 'true')

  toggle.onmousedown = event => {
    event.stopPropagation()
  }
  toggle.onclick = event => {
    event.preventDefault()
    event.stopPropagation()
    setHeaderFolded(header, header.getAttribute(FOLDED_ATTR) !== 'true')
  }

  return toggle
}

export default function setupPreviewHeaderFolding(doc) {
  if (doc == null) return

  const headers = doc.querySelectorAll(HEADING_SELECTOR)
  Array.prototype.forEach.call(headers, header => {
    if (getHeaderFoldRange(header).length === 0) return
    if (header.querySelector(`.${FOLD_TOGGLE_CLASS}`) != null) return

    header.classList.add('previewFoldHeader')
    header.insertBefore(createToggle(doc, header), header.firstChild)
    header.setAttribute(FOLDED_ATTR, 'false')
  })
}
