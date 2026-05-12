import {
  createImportedFileNote,
  findImportSnippetMode
} from 'browser/lib/importedFileNote'

const modeInfo = [
  { name: 'JavaScript', ext: ['js'] },
  { name: 'Python', ext: ['py'] },
  { name: 'Markdown', ext: ['md', 'markdown'] },
  { name: 'Plain Text', ext: ['txt', 'text'] }
]

const options = {
  folder: 'folder-key',
  createdAt: new Date('2020-01-01T00:00:00.000Z'),
  updatedAt: new Date('2020-01-02T00:00:00.000Z')
}

test('detects snippet mode from a code file extension', () => {
  expect(findImportSnippetMode('/notes/curve.py', modeInfo)).toBe('Python')
  expect(findImportSnippetMode('/notes/index.js', modeInfo)).toBe('JavaScript')
})

test('detects snippet mode from compound markdown import filenames', () => {
  expect(findImportSnippetMode('/notes/curve.py.md', modeInfo)).toBe('Python')
  expect(findImportSnippetMode('/notes/index.js.txt', modeInfo)).toBe(
    'JavaScript'
  )
})

test('keeps markdown and plain text imports as markdown notes', () => {
  expect(findImportSnippetMode('/notes/readme.md', modeInfo)).toBeNull()
  expect(findImportSnippetMode('/notes/plain.txt', modeInfo)).toBeNull()

  expect(
    createImportedFileNote('/notes/readme.md', '# Readme', options, modeInfo)
  ).toEqual({
    content: '# Readme',
    folder: options.folder,
    title: 'readme',
    type: 'MARKDOWN_NOTE',
    createdAt: options.createdAt,
    updatedAt: options.updatedAt
  })
})

test('creates snippet notes for imported code files', () => {
  expect(
    createImportedFileNote(
      '/notes/curve.py.md',
      'import bpy',
      options,
      modeInfo
    )
  ).toEqual({
    folder: options.folder,
    title: 'curve.py',
    type: 'SNIPPET_NOTE',
    description: '',
    snippets: [
      {
        name: 'curve.py.md',
        mode: 'Python',
        content: 'import bpy',
        linesHighlighted: []
      }
    ],
    createdAt: options.createdAt,
    updatedAt: options.updatedAt
  })
})
