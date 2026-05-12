import setupPreviewHeaderFolding, {
  getHeaderFoldRange
} from 'browser/lib/previewHeaderFolding'

function setBody(html) {
  document.body.innerHTML = html
}

afterEach(() => {
  document.body.innerHTML = ''
})

test('finds the fold range until the next same or higher heading', () => {
  setBody(`
    <h1>Chapter</h1>
    <p>Intro</p>
    <h2>Section</h2>
    <p>Details</p>
    <h1>Next chapter</h1>
    <p>Outside</p>
  `)

  const chapter = document.querySelector('h1')
  const range = getHeaderFoldRange(chapter)

  expect(range.map(element => element.textContent.trim())).toEqual([
    'Intro',
    'Section',
    'Details'
  ])
})

test('adds fold controls only to headings with foldable content', () => {
  setBody(`
    <h1>Chapter</h1>
    <p>Intro</p>
    <h2>Empty section</h2>
    <h1>Next chapter</h1>
  `)

  setupPreviewHeaderFolding(document)

  expect(document.querySelectorAll('.previewFoldToggle')).toHaveLength(1)
  expect(document.querySelector('h1 .previewFoldToggle')).not.toBeNull()
})

test('folds and expands a rendered heading section', () => {
  setBody(`
    <h1>Chapter</h1>
    <p id="inside">Intro</p>
    <h1>Next chapter</h1>
    <p id="outside">Outside</p>
  `)
  setupPreviewHeaderFolding(document)

  document.querySelector('.previewFoldToggle').click()

  expect(document.getElementById('inside').style.display).toBe('none')
  expect(document.getElementById('outside').style.display).toBe('')

  document.querySelector('.previewFoldToggle').click()

  expect(document.getElementById('inside').style.display).toBe('')
})

test('preserves nested folded sections when expanding a parent heading', () => {
  setBody(`
    <h1>Chapter</h1>
    <p id="intro">Intro</p>
    <h2>Section</h2>
    <p id="details">Details</p>
    <h1>Next chapter</h1>
  `)
  setupPreviewHeaderFolding(document)

  const chapterToggle = document.querySelector('h1 .previewFoldToggle')
  const sectionToggle = document.querySelector('h2 .previewFoldToggle')

  sectionToggle.click()
  chapterToggle.click()
  chapterToggle.click()

  expect(document.getElementById('intro').style.display).toBe('')
  expect(document.querySelector('h2').style.display).toBe('')
  expect(document.getElementById('details').style.display).toBe('none')
})
