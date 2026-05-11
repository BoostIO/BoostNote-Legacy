const test = require('ava')
const printFolder = require('browser/main/lib/dataApi/printFolder')

test('getMarkdownNotes ignores snippets and trashed notes', t => {
  const folderKey = 'folder-a'
  const notes = [
    {
      key: 'note-1',
      type: 'MARKDOWN_NOTE',
      folder: folderKey,
      isTrashed: false
    },
    {
      key: 'note-2',
      type: 'SNIPPET_NOTE',
      folder: folderKey,
      isTrashed: false
    },
    {
      key: 'note-3',
      type: 'MARKDOWN_NOTE',
      folder: folderKey,
      isTrashed: true
    },
    {
      key: 'note-4',
      type: 'MARKDOWN_NOTE',
      folder: 'other-folder',
      isTrashed: false
    }
  ]

  t.deepEqual(printFolder._getMarkdownNotes(notes, folderKey), [notes[0]])
})

test('createPrintableNote joins folder notes into one printable document', t => {
  const note = printFolder._createPrintableNote(
    { key: 'folder-a', name: 'Docs' },
    [
      {
        title: 'First',
        content: 'first body'
      },
      {
        title: 'Second',
        content: 'second body'
      }
    ]
  )

  t.is(note.title, 'Docs')
  t.true(note.content.includes('# First'))
  t.true(note.content.includes('first body'))
  t.true(note.content.includes('# Second'))
  t.true(note.content.includes('second body'))
  t.true(note.content.includes('boostnote-print-page-break'))
})
