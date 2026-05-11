import { findStorage } from 'browser/lib/findStorage'
import resolveStorageData from './resolveStorageData'
import resolveStorageNotes from './resolveStorageNotes'
import getContentFormatter from './getContentFormatter'
import { remote } from 'electron'

function getMarkdownNotes(notes, folderKey) {
  return notes.filter(
    note =>
      note.folder === folderKey &&
      !note.isTrashed &&
      note.type === 'MARKDOWN_NOTE'
  )
}

function normalizeTitle(title) {
  const normalized = String(title || 'Untitled')
    .replace(/\r?\n/g, ' ')
    .trim()

  return normalized || 'Untitled'
}

function createPrintableNote(folder, notes) {
  const content = notes
    .map((note, index) => {
      const breakBefore =
        index === 0
          ? ''
          : '\n\n<div class="boostnote-print-page-break"></div>\n\n'
      const body = note.content || ''

      return `${breakBefore}# ${normalizeTitle(note.title)}\n\n${body}`
    })
    .join('\n\n')

  return {
    type: 'MARKDOWN_NOTE',
    title: folder.name,
    key: `print-folder-${folder.key}`,
    content
  }
}

function addPrintStyles(html) {
  return html.replace(
    '</style>',
    `
.boostnote-print-page-break {
  page-break-after: always;
  break-after: page;
}
</style>`
  )
}

function printHtml(html) {
  const printWindow = new remote.BrowserWindow({
    show: false,
    webPreferences: { webSecurity: false, javascript: false }
  })

  return new Promise((resolve, reject) => {
    printWindow.webContents.on('did-finish-load', () => {
      printWindow.webContents.print({}, success => {
        printWindow.destroy()
        if (success) {
          resolve()
        } else {
          reject(new Error('Print job was cancelled or failed.'))
        }
      })
    })

    printWindow.loadURL(
      'data:text/html;charset=UTF-8,' + encodeURIComponent(html)
    )
  })
}

function printFolder(storageKey, folderKey, config) {
  let targetStorage
  try {
    targetStorage = findStorage(storageKey)
  } catch (e) {
    return Promise.reject(e)
  }

  return resolveStorageData(targetStorage)
    .then(storage => {
      const folder = storage.folders.find(folder => folder.key === folderKey)
      if (folder == null) {
        throw new Error("Target folder doesn't exist.")
      }

      return resolveStorageNotes(storage).then(notes => ({
        storage,
        folder,
        notes: getMarkdownNotes(notes, folderKey)
      }))
    })
    .then(({ storage, folder, notes }) => {
      if (notes.length === 0) {
        throw new Error('No markdown notes found in this folder.')
      }

      const note = createPrintableNote(folder, notes)
      const contentFormatter = getContentFormatter(storage, 'html', config)
      const html = addPrintStyles(contentFormatter(note, '', []))

      return printHtml(html).then(() => ({
        storage,
        folderKey
      }))
    })
}

printFolder._getMarkdownNotes = getMarkdownNotes
printFolder._createPrintableNote = createPrintableNote

module.exports = printFolder
