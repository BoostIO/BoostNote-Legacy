import path from 'path'

const MARKDOWN_IMPORT_EXTENSIONS = ['md', 'markdown', 'txt']
const MARKDOWN_MODE_NAMES = [
  'GitHub Flavored Markdown',
  'Markdown',
  'Plain Text'
]

function normalizeExtension(extension) {
  return extension.replace(/^\./, '').toLowerCase()
}

function findModeByExtension(extension, modeInfo) {
  const normalizedExtension = normalizeExtension(extension)
  return modeInfo.find(mode => {
    if (!Array.isArray(mode.ext)) return false
    return mode.ext.some(ext => normalizeExtension(ext) === normalizedExtension)
  })
}

function isSnippetMode(mode) {
  return mode != null && !MARKDOWN_MODE_NAMES.includes(mode.name)
}

export function findImportSnippetMode(filepath, modeInfo = []) {
  const outerExtension = normalizeExtension(path.extname(filepath))

  if (MARKDOWN_IMPORT_EXTENSIONS.includes(outerExtension)) {
    const title = path.basename(filepath, path.extname(filepath))
    const innerExtension = normalizeExtension(path.extname(title))
    const innerMode = findModeByExtension(innerExtension, modeInfo)
    return isSnippetMode(innerMode) ? innerMode.name : null
  }

  const mode = findModeByExtension(outerExtension, modeInfo)
  return isSnippetMode(mode) ? mode.name : null
}

export function createImportedFileNote(
  filepath,
  content,
  options,
  modeInfo = []
) {
  const title = path.basename(filepath, path.extname(filepath))
  const snippetMode = findImportSnippetMode(filepath, modeInfo)

  if (snippetMode == null) {
    return {
      content,
      folder: options.folder,
      title,
      type: 'MARKDOWN_NOTE',
      createdAt: options.createdAt,
      updatedAt: options.updatedAt
    }
  }

  return {
    folder: options.folder,
    title,
    type: 'SNIPPET_NOTE',
    description: '',
    snippets: [
      {
        name: path.basename(filepath),
        mode: snippetMode,
        content,
        linesHighlighted: []
      }
    ],
    createdAt: options.createdAt,
    updatedAt: options.updatedAt
  }
}
